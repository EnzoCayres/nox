# Axis · finanças pessoais

App de finanças pessoais para o celular: gastos, dívidas, banco e calculadora.
É um PWA: instala na tela inicial pelo navegador, funciona offline e guarda tudo
**só no seu aparelho** (localStorage). Sem login, sem servidor.

## Estrutura

```
index.html            página única do app
manifest.json         nome, cores e ícones (deixa o app instalável)
sw.js                 service worker (funcionamento offline)
css/styles.css        tema escuro e layout
js/utils.js           formatação R$ / datas e a calculadora de contas ("45+12,90-5")
js/store.js           dados, cálculos de saldo/dívidas e backup
js/app.js             telas, formulários e gestos
icons/                ícones do app (PNG + SVG)
```

Não tem build nem dependências: os arquivos são servidos do jeito que estão.

## Testar no computador

O service worker só roda em `https://` ou `localhost`. Na pasta do projeto:

```powershell
npx serve .
```

Abra o endereço que aparecer (ex.: http://localhost:3000).
Abrir o `index.html` direto com dois cliques também funciona, mas sem o modo offline.

## Hospedar de graça

### Opção 1: GitHub Pages

1. Crie um repositório no GitHub (ex.: `nox`) e envie todos os arquivos desta pasta para ele
   (pelo site: **Add file → Upload files** e arraste tudo, mantendo as pastas).
2. No repositório: **Settings → Pages**.
3. Em *Source*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)` e salve.
4. Em 1 ou 2 minutos o app fica em `https://SEU-USUARIO.github.io/nox/`.

### Opção 2: Vercel

1. Entre em vercel.com com sua conta do GitHub.
2. **Add New → Project**, escolha o repositório do Axis.
3. *Framework Preset*: **Other**. Não precisa de comando de build. Clique em **Deploy**.
4. O app fica em `https://nox-xxxx.vercel.app`.

(Sem GitHub: instale a CLI com `npm i -g vercel` e rode `vercel` dentro desta pasta.)

## Instalar no celular

**Android (Chrome):** abra o link do app → menu **⋮** → **Instalar app** (ou
"Adicionar à tela inicial"). O Axis aparece como app normal, em tela cheia.

**iPhone (Safari):** abra o link no **Safari** → botão **Compartilhar** (quadrado com seta)
→ **Adicionar à Tela de Início** → **Adicionar**.

Depois de abrir uma vez com internet, o app funciona sem conexão.

## Backup (importante)

Os dados ficam no navegador do celular. Se você limpar os dados do navegador,
desinstalar o app ou trocar de aparelho, eles somem. Por isso:

- Toque na **engrenagem** (canto superior direito) → **Exportar dados (JSON)** ou
  **Compartilhar backup…** para mandar o arquivo para o Drive, e-mail ou WhatsApp.
- No celular novo: engrenagem → **Importar backup** e escolha o arquivo.

O Axis mostra a data do último backup nas configurações. Faça um de vez em quando.

No iPhone, o app instalado na tela inicial tem um armazenamento separado do Safari:
os dados de um não aparecem no outro. Use sempre o app instalado.

## Como usar (resumo)

- **+ (botão roxo):** adiciona um item na aba em que você está.
- **Campos de valor:** aceitam contas, como `45+12,90-5`. Use os botões + − × ÷ embaixo do campo.
  Ao editar, **+ adicionar** e **− subtrair** somam ou tiram uma quantia do valor atual.
- **Listas:** toque para editar; arraste para a esquerda ou segure para excluir.
- **Dívidas:** toque numa dívida para registrar pagamento parcial, ver o histórico ou marcar como quitada.
- **Banco:** comece informando o saldo atual. Use **Ajustar saldo** quando o valor do app
  não bater com o do banco: a diferença fica registrada no histórico.
- **Calculadora:** **Usar resultado** leva o valor para um novo gasto, dívida ou movimentação.

## Atualizar o app

Edite os arquivos e envie de novo para o GitHub/Vercel. O celular pega a versão nova
na próxima vez que abrir o app com internet (às vezes precisa fechar e abrir duas vezes).
Se adicionar ou renomear arquivos, inclua-os na lista `ASSETS` do `sw.js` e troque
o número em `nox-v3`.
