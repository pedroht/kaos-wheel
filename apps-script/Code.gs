/**
 * @OnlyCurrentDoc
 * (o script só tem permissão sobre ESTA planilha, não sobre o resto do seu Google Drive)
 *
 * API da Roleta do Kaos — cole este arquivo em Extensões → Apps Script da planilha.
 *
 * Leitura (GET) é pública: membros (nome, pontos, exclusão do trem) e histórico da roleta.
 *   Nada mais da planilha sai por aqui (a aba Admins e o link da planilha nunca são expostos).
 * Gravação (POST) exige a chave pessoal de um admin. A aba "Admins" guarda só o HASH da chave,
 *   então nem quem abre a planilha consegue descobrir as chaves.
 *
 * Publicar: Implantar → Nova implantação → Tipo "App da Web"
 *   - Executar como: Eu (dono da planilha)
 *   - Quem pode acessar: Qualquer pessoa
 * Depois de editar este código: Implantar → Gerenciar implantações → editar → "Nova versão".
 */

const CONFIG = {
  MEMBERS_TAB: 'Members',
  MEMBERS_RANGE: 'A2:C101', // A = nome, B = pontos, C = exclude from train (Sim/Não)
  HISTORY_TAB: 'Train Wheel History', // A = data/hora, B = nome, C = tipo, D = re-roll, E = admin
  HISTORY_READ_ROWS: 200,
  ADMINS_TAB: 'Admins',
  ADMINS_RANGE: 'A2:B51', // A = nome do admin, B = hash da chave (gerado pelo menu Kaos)
  LOG_TAB: 'Log', // criada automaticamente: registro de toda alteração feita pelo site
  MIN_KEY_LENGTH: 16,
  MAX_POINTS: 1000000,
  MAX_DELTA: 100000,
  CACHE_SECONDS: 15, // leitura pública fica em cache para aguentar muitos acessos
};

const HASH_PREFIX = 'sha256:';

/* ---------------- entrada ---------------- */

function doGet() {
  try {
    return jsonText(readAllCached());
  } catch (err) {
    return json({ ok: false, error: message(err) });
  }
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
    if (!body || typeof body !== 'object') throw new Error();
  } catch (err) {
    return json({ ok: false, error: 'Requisição inválida.' });
  }

  try {
    const admin = findAdmin(body.key);
    if (!admin) return json({ ok: false, code: 'UNAUTHORIZED', error: 'Chave de admin inválida.' });
    if (body.action === 'whoami') return json({ ok: true, admin: admin });

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      let result;
      switch (body.action) {
        case 'adjustPoints': {
          const delta = toInt(body.delta);
          if (Math.abs(delta) > CONFIG.MAX_DELTA) throw new Error('Alteração de pontos grande demais.');
          result = changePoints(admin, body.name, function (p) { return p + delta; });
          break;
        }
        case 'setPoints': {
          const value = toInt(body.value);
          result = changePoints(admin, body.name, function () { return value; });
          break;
        }
        case 'setExclude':
          result = setExclude(admin, body.name, body.exclude === true);
          break;
        case 'addHistory':
          result = { entry: addHistory(admin, body) };
          break;
        default:
          throw new Error('Ação desconhecida.');
      }
      invalidateCache();
      return json(Object.assign({ ok: true }, result));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json({ ok: false, error: message(err) });
  }
}

/* ---------------- leitura ---------------- */

function readAllCached() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('data');
  if (hit) return hit;
  const text = JSON.stringify(Object.assign({ ok: true }, readAll()));
  if (text.length < 90000) cache.put('data', text, CONFIG.CACHE_SECONDS);
  return text;
}

function invalidateCache() {
  CacheService.getScriptCache().remove('data');
}

function readAll() {
  const members = getSheet(CONFIG.MEMBERS_TAB).getRange(CONFIG.MEMBERS_RANGE).getValues()
    .filter(function (r) { return String(r[0]).trim(); })
    .map(function (r) { return { name: String(r[0]).trim(), points: toNumber(r[1]), exclude: toBool(r[2]) }; });

  const hs = getSheet(CONFIG.HISTORY_TAB);
  const rows = Math.min(Math.max(hs.getLastRow() - 1, 0), CONFIG.HISTORY_READ_ROWS);
  const history = rows === 0 ? [] : hs.getRange(2, 1, rows, 5).getDisplayValues()
    .filter(function (r) { return r[1].trim(); })
    .map(function (r) {
      return { date: r[0], name: r[1].trim(), type: r[2].trim(), reroll: toBool(r[3]), by: r[4].trim() };
    });

  return {
    title: SpreadsheetApp.getActive().getName(),
    members: members,
    history: history,
    updatedAt: new Date().toISOString(),
  };
}

/* ---------------- gravação ---------------- */

function membersRange() {
  return getSheet(CONFIG.MEMBERS_TAB).getRange(CONFIG.MEMBERS_RANGE);
}

/** Só aceita nomes que existem na aba Members (impede gravar texto arbitrário). */
function memberIndex(range, name) {
  name = String(name || '').trim();
  const names = range.getValues().map(function (r) { return String(r[0]).trim(); });
  const idx = name ? names.indexOf(name) : -1;
  if (idx === -1) throw new Error('Membro não encontrado na aba ' + CONFIG.MEMBERS_TAB + '.');
  return idx;
}

function changePoints(admin, name, fn) {
  const range = membersRange();
  const idx = memberIndex(range, name);
  const member = String(range.getCell(idx + 1, 1).getValue()).trim();
  const cell = range.getCell(idx + 1, 2);
  const before = toNumber(cell.getValue());
  let value = fn(before);
  if (!isFinite(value)) throw new Error('Valor de pontos inválido.');
  value = Math.min(CONFIG.MAX_POINTS, Math.max(0, Math.round(value))); // nunca negativo
  cell.setValue(value);
  log(admin, 'pontos', member, before, value);
  return { name: member, points: value };
}

/** Coluna C (Exclude from train): Sim = fora do trem da noite. */
function setExclude(admin, name, exclude) {
  const range = membersRange();
  const idx = memberIndex(range, name);
  const member = String(range.getCell(idx + 1, 1).getValue()).trim();
  const cell = range.getCell(idx + 1, 3);
  const before = cell.getDisplayValue();
  cell.setValue(exclude ? 'Sim' : 'Não');
  log(admin, 'trem da noite', member, before, exclude ? 'Sim (fora)' : 'Não (no trem)');
  return { name: member, exclude: exclude };
}

function addHistory(admin, body) {
  const type = body.type === 'VIP' ? 'VIP' : body.type === 'Condutor' ? 'Condutor' : null;
  if (!type) throw new Error('Tipo inválido.');
  const range = membersRange();
  // o nome gravado é o que está na planilha, nunca o texto enviado
  const member = String(range.getCell(memberIndex(range, body.name) + 1, 1).getValue()).trim();
  const reroll = body.reroll === true;

  const hs = getSheet(CONFIG.HISTORY_TAB);
  if (hs.getMaxRows() >= 2) hs.insertRowBefore(2);
  else hs.insertRowAfter(1);
  hs.getRange(2, 1, 1, 5).setValues([[new Date(), safeText(member), type, reroll ? 'Sim' : 'Não', safeText(admin)]]);

  return { date: hs.getRange(2, 1).getDisplayValue(), name: member, type: type, reroll: reroll, by: admin };
}

/** Registro de auditoria: quem mudou o quê e quando. */
function log(admin, action, member, before, after) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(CONFIG.LOG_TAB);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.LOG_TAB);
    sh.appendRow(['Data/hora', 'Admin', 'Ação', 'Membro', 'Antes', 'Depois']);
    sh.setFrozenRows(1);
  }
  sh.appendRow([new Date(), safeText(admin), action, safeText(member), safeText(before), safeText(after)]);
}

/* ---------------- admins ---------------- */

function findAdmin(key) {
  key = String(key || '').trim();
  if (key.length < CONFIG.MIN_KEY_LENGTH || key.length > 200) return null;
  const hash = HASH_PREFIX + sha256(key);
  const rows = getSheet(CONFIG.ADMINS_TAB).getRange(CONFIG.ADMINS_RANGE).getValues();
  for (let i = 0; i < rows.length; i++) {
    const name = String(rows[i][0]).trim();
    const stored = String(rows[i][1]).trim();
    // Só aceita chaves guardadas como hash; chaves em texto puro são ignoradas
    if (name && stored.indexOf(HASH_PREFIX) === 0 && safeEquals(stored, hash)) return name;
  }
  return null;
}

function sha256(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); })
    .join('');
}

/** Comparação em tempo constante. */
function safeEquals(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Menu na planilha. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Kaos')
    .addItem('Gerar chave para o admin da linha selecionada', 'generateKeyForSelectedRow')
    .addItem('Proteger chaves antigas (converter para hash)', 'hashExistingKeys')
    .addToUi();
}

function generateKeyForSelectedRow() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const ui = SpreadsheetApp.getUi();
  if (sheet.getName() !== CONFIG.ADMINS_TAB) {
    ui.alert('Selecione uma linha na aba "' + CONFIG.ADMINS_TAB + '".');
    return;
  }
  const row = sheet.getActiveRange().getRow();
  if (row < 2 || !String(sheet.getRange(row, 1).getValue()).trim()) {
    ui.alert('Selecione a linha de um admin (com o nome preenchido na coluna A).');
    return;
  }
  // 32 caracteres aleatórios (~122 bits): impossível de adivinhar por tentativa
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
  sheet.getRange(row, 2).setValue(HASH_PREFIX + sha256(key));
  ui.alert(
    'Chave de ' + sheet.getRange(row, 1).getValue() + ':\n\n' + key +
    '\n\nCopie e envie AGORA, em privado. Ela não fica salva na planilha (só o hash) e não poderá ser vista de novo.' +
    '\nSe perder, gere outra.'
  );
}

/** Converte chaves antigas (texto puro) em hash, sem mudar a chave que o admin usa. */
function hashExistingKeys() {
  const range = getSheet(CONFIG.ADMINS_TAB).getRange(CONFIG.ADMINS_RANGE);
  const values = range.getValues();
  let converted = 0;
  let tooShort = 0;
  values.forEach(function (r) {
    const k = String(r[1]).trim();
    if (!k || k.indexOf(HASH_PREFIX) === 0) return;
    if (k.length < CONFIG.MIN_KEY_LENGTH) {
      tooShort++;
      return;
    }
    r[1] = HASH_PREFIX + sha256(k);
    converted++;
  });
  range.setValues(values);
  SpreadsheetApp.getUi().alert(
    converted + ' chave(s) convertida(s) para hash.' +
    (tooShort ? '\n' + tooShort + ' chave(s) curta(s) demais foram ignoradas: gere novas pelo menu.' : '')
  );
}

/* ---------------- utilitários ---------------- */

function getSheet(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Aba "' + name + '" não encontrada na planilha.');
  return sh;
}

function toNumber(v) {
  const n = typeof v === 'number' ? v : Number(String(v === undefined || v === null ? '' : v).replace(',', '.'));
  return isFinite(n) ? n : 0;
}

function toInt(v) {
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('Número inválido.');
  return Math.round(v);
}

/** Sim / S / Yes / True / X / 1 / caixa de seleção marcada. */
function toBool(v) {
  return v === true || /^(sim|s|yes|y|true|verdadeiro|x|1)$/i.test(String(v === undefined || v === null ? '' : v).trim());
}

/** Impede que um texto seja interpretado como fórmula ao ser gravado (=, +, -, @). */
function safeText(v) {
  const s = String(v === undefined || v === null ? '' : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function message(err) {
  return String((err && err.message) || err);
}

function json(obj) {
  return jsonText(JSON.stringify(obj));
}

function jsonText(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
