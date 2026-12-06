/**
 * Armazenamento dos documentos de identidade no Google Drive.
 *
 * Os arquivos ficam privados na conta que executa o Web App. O download é
 * feito pelo servidor (google.script.run), sem necessidade de compartilhar
 * o arquivo publicamente.
 */

var DEFAULT_DOCUMENT_FOLDER_NAME = 'AFL - Documentos de Identidade';
var MAX_IDENTITY_DOCUMENT_BYTES = 5 * 1024 * 1024;

var ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

var DocumentService = {
  upload: function (base64Data, fileName, mimeType) {
    var normalizedMimeType = normalizeDocumentMimeType_(
      mimeType,
      fileName
    );
    var data = String(base64Data || '');

    if (!data) {
      throw new ApiError_(
        'VALIDATION',
        'Nenhum conteúdo de arquivo foi enviado.'
      );
    }

    var bytes;

    try {
      bytes = Utilities.base64Decode(data);
    } catch (error) {
      throw new ApiError_(
        'VALIDATION',
        'O arquivo enviado não pôde ser decodificado.'
      );
    }

    if (!bytes || bytes.length === 0) {
      throw new ApiError_('VALIDATION', 'O arquivo enviado está vazio.');
    }

    if (bytes.length > MAX_IDENTITY_DOCUMENT_BYTES) {
      throw new ApiError_(
        'VALIDATION',
        'O documento deve ter no máximo 5 MB.'
      );
    }

    var folder = getOrCreateDocumentFolder_();
    var originalName = sanitizeDocumentFileName_(
      fileName || 'documento-de-identidade'
    );
    var blob = Utilities.newBlob(bytes, normalizedMimeType, originalName);
    var file = folder.createFile(blob);

    return {
      id: file.getId(),
      name: file.getName(),
      mimeType: normalizedMimeType,
      size: bytes.length,
      uploadedAt: new Date().toISOString(),
    };
  },

  getFile: function (fileId) {
    if (!fileId) {
      throw new ApiError_(
        'VALIDATION',
        'Informe o identificador do documento.'
      );
    }

    var file;

    try {
      file = DriveApp.getFileById(String(fileId));
    } catch (error) {
      throw new ApiError_(
        'NOT_FOUND',
        'Documento não encontrado no Google Drive.'
      );
    }

    var blob = file.getBlob();
    var bytes = blob.getBytes();

    if (bytes.length > MAX_IDENTITY_DOCUMENT_BYTES) {
      throw new ApiError_(
        'VALIDATION',
        'O documento excede o limite de 5 MB.'
      );
    }

    return {
      name: file.getName(),
      mimeType: blob.getContentType(),
      dataBase64: Utilities.base64Encode(bytes),
    };
  },
};

function getOrCreateDocumentFolder_() {
  var properties = PropertiesService.getScriptProperties();
  var folderId = properties.getProperty('DRIVE_FOLDER_ID');
  var folderName =
    properties.getProperty('DRIVE_FOLDER_NAME') ||
    DEFAULT_DOCUMENT_FOLDER_NAME;

  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (error) {
      throw new ApiError_(
        'CONFIG',
        'A pasta definida em DRIVE_FOLDER_ID não foi encontrada ou não está acessível. Corrija o ID ou remova essa propriedade para criar uma nova pasta.'
      );
    }
  }

  var folders = DriveApp.getFoldersByName(folderName);
  var folder = folders.hasNext()
    ? folders.next()
    : DriveApp.createFolder(folderName);

  properties.setProperty('DRIVE_FOLDER_ID', folder.getId());
  Logger.log('Pasta de documentos pronta: ' + folder.getUrl());

  return folder;
}

function normalizeDocumentMimeType_(mimeType, fileName) {
  var normalized = String(mimeType || '').toLowerCase();
  var extension = String(fileName || '')
    .split('.')
    .pop()
    .toLowerCase();

  if (!normalized) {
    if (extension === 'pdf') {
      normalized = 'application/pdf';
    } else if (extension === 'jpg' || extension === 'jpeg') {
      normalized = 'image/jpeg';
    } else if (extension === 'png') {
      normalized = 'image/png';
    }
  }

  if (ALLOWED_DOCUMENT_MIME_TYPES.indexOf(normalized) === -1) {
    throw new ApiError_(
      'VALIDATION',
      'Envie um documento em PDF, JPG ou PNG.'
    );
  }

  return normalized;
}

function sanitizeDocumentFileName_(fileName) {
  var sanitized = String(fileName)
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

  return sanitized || 'documento-de-identidade';
}

/**
 * Execute uma vez no editor após o push para autorizar o acesso ao Drive e
 * preparar a pasta de documentos.
 */
function autorizarDocumentosAgora() {
  var folder = getOrCreateDocumentFolder_();
  Logger.log('Pasta de documentos pronta: ' + folder.getUrl());
  return folder.getUrl();
}
