# Gerenciamento de contas ZTE

Aplicação web para o CRUD de contas de usuário da plataforma ZTE, construída com **React + TypeScript**, **IBM Carbon Design System**, fonte **IBM Plex** e persistência em **Google Sheets**.

Todo o sistema roda no **Google Apps Script**:

- O Apps Script serve a interface React empacotada em um único `Index.html`.
- A interface conversa com o servidor por `google.script.run` (sem CORS, sem token e sem URL de API).
- Os dados são lidos e gravados em uma planilha do Google Sheets.
- A mesma API também pode ser consumida externamente via Web App (`?action=...`), se necessário.

## Recursos

- Cadastro com nome completo, CPF, RG, data de nascimento, nome da mãe, telefone, e-mail, endereço, CEP e CNH/RG com CPF.
- Listagem com busca por nome, CPF, RG, e-mail, telefone e demais dados.
- Página de detalhes da conta com todos os dados cadastrados, edição e exclusão.
- Seção de projetos na página de detalhes, com nome do projeto e validade do cadastro.
- Definição e alteração da senha de acesso na página de detalhes, com exibição mascarada e opção de mostrar a senha.
- Upload do documento de identidade no cadastro, com armazenamento privado no Google Drive e download pela página de detalhes.
- Filtros por status e perfil de acesso.
- Ordenação por coluna e paginação.
- Criação e edição de contas em modal com fluxo em três etapas e validação por etapa.
- Exclusão com confirmação e ação destrutiva destacada.
- Indicadores de total, ativos, bloqueados e administradores.
- Notificações de sucesso e erro.
- Layout responsivo, com estados de carregamento, vazio e falha.
- Modo demonstração com `localStorage` para desenvolvimento local.
- Acessibilidade: skip link, landmarks, rótulos, foco visível e mensagens de erro associadas aos campos.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Interface | React 19 + TypeScript + Vite |
| Design system | `@carbon/react` (Carbon 11) + `@carbon/icons-react` |
| Tipografia | IBM Plex Sans e IBM Plex Mono (via `@carbon/styles`) |
| Servidor | Google Apps Script (`HtmlService` + `google.script.run`) |
| Persistência | Google Sheets |

## Estrutura do projeto

```text
.
├── apps-script/            # Projeto publicado no Apps Script
│   ├── appsscript.json
│   ├── ApiError.gs
│   ├── Code.gs             # doGet/doPost e funções do google.script.run
│   ├── Documents.gs        # Upload e download de documentos no Drive
│   ├── UserRepository.gs   # Leitura e escrita na planilha
│   ├── UserService.gs      # Regras de negócio e validações
│   └── Index.html          # Gerado pelo build (React + CSS + JS embutidos)
├── web/                    # Código-fonte do front-end
│   ├── src/api/            # Clientes google.script.run, REST e demonstração
│   ├── src/components/
│   ├── src/hooks/
│   ├── src/pages/          # Listagem e detalhes da conta
│   ├── src/styles/
│   ├── src/utils/
│   └── vite.config.ts      # Gera apps-script/Index.html automaticamente
├── .clasp.json             # rootDir aponta para apps-script/
└── README.md
```

## Como funciona dentro do Apps Script

1. `doGet(e)` sem parâmetro `action` entrega `Index.html` pelo `HtmlService`.
2. O React detecta `google.script.run` e passa a usá-lo como fonte de dados.
3. O navegador chama `apiList`, `apiCreate`, `apiUpdate` e `apiDelete`.
4. Essas funções executam `UserService`, que lê e grava na planilha.
5. O `google.script.run` devolve um envelope `{ ok, data, error }` para a interface.

Assim não é necessário configurar `VITE_API_URL`, `API_TOKEN` nem CORS para o aplicativo interno.

## Configuração inicial

### 1. Planilha: automática ou existente

Na primeira execução, se não existir uma planilha configurada, o Apps Script **cria automaticamente** uma planilha chamada `ZTE - Gerenciamento de Contas`, cria a aba `Usuarios`, grava os cabeçalhos e salva o ID em `SPREADSHEET_ID`.

A aba segue este formato:

```text
id | name | cpf | rg | birthDate | motherName | email | phone | address | zipCode | document | username | role | status | createdAt | updatedAt | projects | password | documentFile
```

A coluna `projects` armazena um JSON com os projetos do usuário:

```json
[
  {
    "id": "uuid-do-projeto",
    "name": "Expansão 5G — São Paulo",
    "validUntil": "2027-06-30"
  }
]
```

A coluna `documentFile` armazena os metadados do documento de identidade:

```json
{
  "id": "id-do-arquivo-no-drive",
  "name": "rg-frente.png",
  "mimeType": "image/png",
  "size": 123456,
  "uploadedAt": "2026-12-05T21:00:00.000Z"
}
```

Planilhas criadas por versões anteriores são migradas automaticamente: os campos antigos são preservados e as novas colunas são adicionadas com valores vazios.

Para usar uma planilha existente, informe o ID dela em `SPREADSHEET_ID`. Se a primeira linha já existir, ela precisa ter exatamente esses cabeçalhos, nesta ordem.

### 2. Configure as propriedades do script

No editor do Apps Script, acesse **Configurações do projeto → Propriedades do script**:

| Propriedade | Obrigatória | Descrição |
| --- | --- | --- |
| `SPREADSHEET_ID` | Não | ID da planilha existente. Se ficar vazio, uma nova planilha é criada automaticamente e o ID é salvo aqui. |
| `SPREADSHEET_TITLE` | Não | Nome da planilha criada automaticamente. Padrão: `ZTE - Gerenciamento de Contas`. |
| `SHEET_NAME` | Não | Nome da aba. Padrão: `Usuarios`. |
| `API_TOKEN` | Não | Usado apenas pela API REST externa (`?action=...`). O app interno via `google.script.run` não usa token. |
| `DRIVE_FOLDER_ID` | Não | ID da pasta do Drive onde os documentos serão salvos. Se vazio, a pasta é criada automaticamente. |
| `DRIVE_FOLDER_NAME` | Não | Nome da pasta criada automaticamente. Padrão: `AFL - Documentos de Identidade`. |

> Para criar a planilha imediatamente e autorizar o acesso ao Drive, execute uma vez no editor do Apps Script a função `criarPlanilhaAgora`. Para preparar a pasta de documentos e autorizar o Drive, execute `autorizarDocumentosAgora`.

### 3. Compile o front-end

```bash
cd web
npm install
npm run build
```

O build gera `apps-script/Index.html` com todo o CSS e JavaScript embutidos. Esse arquivo é ignorado pelo Git, mas é necessário para o `clasp push`.

### 4. Envie o projeto para o Apps Script

Na raiz do repositório:

```bash
clasp login
clasp push
```

Ou, a partir de `web/`:

```bash
npm run push:gas
```

### 5. Autorize o Drive e publique uma nova versão

No editor do Apps Script, execute uma vez a função `autorizarDocumentosAgora` para autorizar o acesso ao Drive e criar/reutilizar a pasta de documentos. A URL da pasta aparece no log.

Depois, acesse **Implantar → Gerenciar implantações** e edite a implantação existente criando uma **nova versão**. O `clasp push` atualiza o código do projeto, mas a URL `/exec` continua servindo a última versão publicada até que uma nova versão seja criada.

Configuração recomendada:

- **Executar como:** `Eu` (sua conta)
- **Quem pode acessar:** `Qualquer pessoa com conta do Google` ou `Somente pessoas do domínio`

O `appsscript.json` vem com `ANYONE_ANONYMOUS` para facilitar o primeiro teste. Para um sistema de contas, restrinja o acesso na tela de implantação.

### 6. Abra a URL do Web App

A URL `/exec` agora abre a interface React. Exemplo:

```text
https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec
```

A API REST continua disponível com `?action=...`:

```text
https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec?action=list
```

## Desenvolvimento local

Sem o ambiente do Apps Script, o front-end roda em modo demonstração com dados no `localStorage`:

```bash
cd web
npm install
npm run dev
```

Acesse `http://localhost:5173`.

Para testar o front-end localmente contra a API publicada, crie `web/.env.local`:

```dotenv
VITE_API_URL=https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec
VITE_API_TOKEN=SEU_TOKEN
VITE_USE_MOCK=false
```

## Contrato da API REST (opcional)

Ações via `POST` com `Content-Type: text/plain;charset=utf-8`:

```json
{
  "action": "list",
  "token": "opcional",
  "payload": {}
}
```

| Ação | Payload |
| --- | --- |
| `health` | — |
| `list` | — |
| `create` | `name`, `cpf`, `rg`, `birthDate`, `motherName`, `email`, `phone`, `address`, `zipCode`, `document`, `username`, `role`, `status`, `projects`, `password`, `documentFile` |
| `update` | Mesmos campos de `create` + `id` |
| `delete` | `id` |
| `uploadDocument` | `dataBase64`, `fileName`, `mimeType` |
| `getDocumentFile` | `id` |

Também é possível usar `GET`:

```text
?action=health&token=SEU_TOKEN
?action=list&token=SEU_TOKEN
```

Resposta:

```json
{
  "ok": true,
  "version": "1.0.0",
  "data": {}
}
```

Erro:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION",
    "message": "Descrição legível do erro."
  }
}
```

Perfis aceitos: `Administrador`, `Supervisor`, `Operador`, `Auditor`, `Visualizador`.
Status aceitos: `Ativo`, `Inativo`, `Bloqueado`.

### Validações do cadastro

- `cpf`: obrigatório, 11 dígitos, validado pelos dígitos verificadores e único.
- `rg`: obrigatório.
- `birthDate`: obrigatório, no formato `AAAA-MM-DD`, não pode estar no futuro.
- `zipCode`: obrigatório, 8 dígitos.
- `document`: obrigatório (CNH ou RG com CPF).
- `email`, `username` e `cpf` não podem se repetir.
- `phone`, `address` e `motherName` são obrigatórios.
- Cada projeto exige `name` e `validUntil` (`AAAA-MM-DD`). A validade pode estar no passado para representar um projeto vencido.
- O usuário pode ter no máximo 50 projetos.
- `password` é opcional; quando informada, deve ter entre 6 e 64 caracteres.
- `documentFile` é opcional e recebe os metadados retornados pelo upload.
- O documento de identidade deve ser PDF, JPG ou PNG, com no máximo 5 MB.

## Design system

- Componentes Carbon: `Header`, `Button`, `DataTable`, `Pagination`, `Search`, `Dropdown`, `Modal`, `TextInput`, `Select`, `TextArea`, `Tag`, `Tile`, `ToastNotification` e `InlineNotification`.
- Tema `g10` aplicado ao conteúdo; cabeçalho no tema padrão do Carbon.
- Espaçamentos e tipografia usando os módulos SCSS oficiais `spacing` e `type`.
- IBM Plex Sans e IBM Plex Mono carregadas pelo `@carbon/styles`.
- Cores, bordas e estados usando tokens CSS do Carbon.

## Scripts

```bash
cd web
npm run dev       # desenvolvimento local com modo demonstração
npm run build     # build + geração de apps-script/Index.html
npm run preview   # pré-visualização do build
npm run lint      # oxlint
npm run push:gas  # build + clasp push
```

## Solução de problemas

### “Nenhuma planilha configurada”

Versões anteriores exigiam `SPREADSHEET_ID`. Atualize o projeto com o código novo:

```bash
cd web
npm run build
cd ..
clasp push
```

Depois, no editor do Apps Script, selecione a função `criarPlanilhaAgora` e clique em **Executar**. Ela:

1. solicita as autorizações necessárias (Sheets/Drive);
2. cria a planilha e a aba `Usuarios`;
3. salva o `SPREADSHEET_ID` nas propriedades do script;
4. mostra a URL da planilha no log.

Por fim, crie uma nova versão da implantação.

### Erro de permissão do Drive

Se aparecer:

```text
Você não tem permissão para chamar DriveApp.getFoldersByName
```

significa que a versão publicada ainda não recebeu o escopo do Google Drive.

1. Envie o código atualizado:

```bash
cd web
npm run build
cd ..
clasp push
```

2. No editor do Apps Script, selecione a função `autorizarDocumentosAgora` e clique em **Executar**.
3. Autorize o acesso ao Google Drive na tela de permissões.
4. Confira no log a URL da pasta criada.
5. Crie uma **nova versão da implantação** em **Implantar → Gerenciar implantações → editar → Nova versão**.
6. Abra novamente a URL `/exec`.

Só executar a função no editor não atualiza automaticamente a versão que está publicada; por isso a nova versão da implantação é necessária.

### A planilha configurada não é encontrada

Se `SPREADSHEET_ID` existir mas estiver incorreto ou a planilha não estiver acessível à conta que executa a implantação:

- corrija o ID, ou
- remova a propriedade `SPREADSHEET_ID` e execute `criarPlanilhaAgora` para gerar uma nova planilha.

## Observações e segurança

- O `Index.html` gerado tem cerca de 1,9 MB (CSS e JS embutidos). Ele é necessário porque o Apps Script não serve arquivos estáticos com hashes.
- A senha é armazenada em texto na planilha. Restrinja o acesso à planilha e publique o Web App apenas para pessoas autorizadas. Para maior segurança, evolua o armazenamento para um hash ou para um cofre de segredos.
- Os documentos de identidade ficam em uma pasta privada no Google Drive da conta que executa o Web App. O download é feito pelo servidor via `google.script.run`, sem links públicos. Ainda assim, restrinja o acesso ao Web App e à conta proprietária do Drive.
- O `API_TOKEN` protege apenas a API REST externa. O app servido pelo Apps Script é protegido pela configuração de acesso da implantação.
- Para restringir o uso a uma organização, publique com acesso `Somente pessoas do domínio`.
- A API retorna todas as contas e a paginação é feita no cliente. Para bases muito grandes, evolua `list` para paginar no servidor.
- Exclusões são definitivas: a linha é removida da planilha.
- O fuso do projeto Apps Script está definido como `America/Sao_Paulo`; os timestamps são gravados em ISO 8601 (UTC).
