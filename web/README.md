# Front-end — Gerenciamento de contas ZTE

Aplicação React + TypeScript + Vite com o design system IBM Carbon.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Sem `VITE_API_URL` e sem `google.script.run`, a aplicação roda em **modo demonstração** com dados no `localStorage`.

## Build para o Google Apps Script

```bash
npm run build
```

Além de gerar `dist/`, o build cria `../apps-script/Index.html` com CSS e JavaScript embutidos. O Apps Script entrega esse arquivo pelo `HtmlService`.

Fluxo completo:

```bash
npm run build
cd ..
clasp push
```

Depois, no Apps Script, crie uma **nova versão** da implantação para que a URL `/exec` passe a servir o build atualizado.

## Variáveis de ambiente (opcionais)

Use apenas se quiser testar o front-end local contra a API REST publicada:

```dotenv
VITE_API_URL=https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec
VITE_API_TOKEN=seu-token
VITE_USE_MOCK=false
```

Consulte o [README principal](../README.md) para configurar a planilha e a implantação.
