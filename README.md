# Roleta do Kaos

Site da aliança: roleta do trem da manhã (Condutor + VIP), leaderboard do trem da noite e pontos dos membros.
Os dados ficam numa planilha do Google, acessada por um Apps Script.

- **Visitantes**: veem roleta, histórico, leaderboard e pontos. Podem girar a roleta, mas nada é salvo.
- **Admins**: entram com uma chave pessoal (página `/admin`) e podem salvar rolagens e editar pontos.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # e preencha VITE_API_URL
npm run dev
```

Sem `VITE_API_URL` o site abre em modo demonstração, com dados de exemplo.

## Planilha

A linha 1 de cada aba é cabeçalho; os dados começam na linha 2.

| Aba | Colunas |
| --- | --- |
| `Members` | A Nome · B Pontos · C Exclude from train (Sim/Não) |
| `Train Wheel History` | A Data/hora · B Nome · C Tipo · D Re-roll · E Admin (preenchida pelo site) |
| `Admins` | A Nome do admin · B Hash da chave (gerado pelo menu **Kaos**) |
| `Log` | criada sozinha: registro de toda alteração feita pelo site |

## Apps Script

1. Na planilha: **Extensões → Apps Script**, cole o conteúdo de [`apps-script/Code.gs`](apps-script/Code.gs) e salve.
2. **Implantar → Nova implantação → App da Web**: executar como **Eu**, acesso **Qualquer pessoa**.
3. Copie a URL que termina em `/exec` e use como `VITE_API_URL`.
4. Recarregue a planilha: o menu **Kaos → Gerar chave** cria a chave de cada admin. A chave aparece uma única vez; na planilha fica só o hash.
   Chaves antigas em texto puro: use **Kaos → Proteger chaves antigas**.

Ao alterar o script: **Implantar → Gerenciar implantações → editar → Nova versão** (a URL continua a mesma).

## Publicar (Vercel ou Netlify)

Importe o repositório e cadastre a variável de ambiente `VITE_API_URL` no painel do projeto.
Build: `npm run build` · pasta publicada: `dist`. O fallback de rotas já está em `vercel.json` e `public/_redirects`.

## Segurança

- O site não conhece o link nem o ID da planilha; só a URL do Apps Script.
- Leitura pública devolve apenas membros e histórico. A aba `Admins` nunca é exposta.
- Gravar exige chave de admin. A planilha guarda só o hash (SHA-256), então quem tiver acesso à planilha não descobre as chaves.
- O script só aceita nomes que existem na aba `Members`, valida números, nunca deixa pontos negativos e impede gravar fórmulas.
- O script tem permissão só sobre esta planilha (`@OnlyCurrentDoc`).
- Cabeçalhos de segurança (CSP etc.) em `vercel.json` e `public/_headers`.
- **Compartilhamento da planilha:** deixe como "Restrito". Quem tem acesso de edição à planilha também pode editar o script.
