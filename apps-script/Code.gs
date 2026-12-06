/**
 * API de gerenciamento de contas da plataforma ZTE.
 *
 * A API é publicada como Web App do Google Apps Script e usa uma planilha
 * do Google Sheets como fonte de dados.
 *
 * Ações disponíveis:
 *   - health
 *   - list
 *   - create
 *   - update
 *   - delete
 *
 * Todas as ações podem ser chamadas via POST com o corpo:
 *   { "action": "list", "token": "opcional", "payload": {} }
 *
 * A ação "list" e "health" também aceitam GET:
 *   ?action=list&token=opcional
 */

var API_VERSION = '1.0.0';

function doGet(e) {
  var params = (e && e.parameter) || {};

  // Sem "action", entrega a interface React empacotada em Index.html.
  if (!params.action) {
    return serveApp_();
  }

  return handleApiRequest_({
    action: params.action,
    token: params.token || '',
    payload: parseJson_(params.payload, {}),
  });
}

function serveApp_() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Gerenciamento de contas ZTE')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Funções chamadas pela interface via google.script.run.
 * Retornam o mesmo envelope da API REST para manter o contrato.
 */
function apiList() {
  return runServerAction_(function () {
    return UserService.list();
  });
}

function apiCreate(input) {
  return runServerAction_(function () {
    return UserService.create(input);
  });
}

function apiUpdate(id, input) {
  return runServerAction_(function () {
    return UserService.update(id, input);
  });
}

function apiDelete(id) {
  return runServerAction_(function () {
    return UserService.remove(id);
  });
}

function apiUploadDocument(base64Data, fileName, mimeType) {
  return runServerAction_(function () {
    return DocumentService.upload(base64Data, fileName, mimeType);
  });
}

function apiGetDocumentFile(fileId) {
  return runServerAction_(function () {
    return DocumentService.getFile(fileId);
  });
}

function runServerAction_(callback) {
  try {
    return {
      ok: true,
      version: API_VERSION,
      data: callback(),
    };
  } catch (error) {
    return {
      ok: false,
      version: API_VERSION,
      error: {
        code: error && error.code ? error.code : 'INTERNAL',
        message:
          error && error.message
            ? error.message
            : 'Erro inesperado ao processar a requisição.',
      },
    };
  }
}

function doPost(e) {
  var body = parseJson_(e && e.postData && e.postData.contents, null);

  if (!body) {
    return jsonResponse_({
      ok: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Corpo da requisição inválido. Envie um JSON válido.',
      },
    });
  }

  return handleApiRequest_(body);
}

function handleApiRequest_(request) {
  try {
    assertApiToken_(request.token);

    var action = request.action;
    var payload = request.payload || {};
    var data;

    switch (action) {
      case 'health':
        data = {
          status: 'ok',
          version: API_VERSION,
          serverTime: new Date().toISOString(),
        };
        break;
      case 'list':
        data = UserService.list();
        break;
      case 'create':
        data = UserService.create(payload);
        break;
      case 'update':
        data = UserService.update(payload.id, payload);
        break;
      case 'delete':
        data = UserService.remove(payload.id);
        break;
      case 'uploadDocument':
        data = DocumentService.upload(
          payload.dataBase64,
          payload.fileName,
          payload.mimeType
        );
        break;
      case 'getDocumentFile':
        data = DocumentService.getFile(payload.id);
        break;
      default:
        throw new ApiError_(
          'NOT_FOUND',
          'Ação desconhecida: "' + String(action) + '".'
        );
    }

    return jsonResponse_({
      ok: true,
      version: API_VERSION,
      data: data,
    });
  } catch (error) {
    return jsonResponse_({
      ok: false,
      version: API_VERSION,
      error: {
        code: error && error.code ? error.code : 'INTERNAL',
        message:
          error && error.message
            ? error.message
            : 'Erro inesperado ao processar a requisição.',
      },
    });
  }
}

function parseJson_(value, fallback) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

/**
 * Token compartilhado opcional. Configure a propriedade de script API_TOKEN
 * para exigir o envio do token em todas as requisições.
 */
function assertApiToken_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');

  if (expected && String(token || '') !== expected) {
    throw new ApiError_(
      'UNAUTHORIZED',
      'Token de acesso inválido. Verifique a configuração do aplicativo.'
    );
  }
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
