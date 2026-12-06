/**
 * Repositório de usuários no Google Sheets.
 *
 * A planilha é tratada como um banco de dados simples: a primeira linha contém
 * os cabeçalhos e cada linha seguinte representa um usuário.
 *
 * Variáveis de script suportadas:
 *   - SPREADSHEET_ID: ID da planilha. Se ausente, usa a planilha vinculada ou
 *     cria uma nova planilha automaticamente.
 *   - SPREADSHEET_TITLE: nome da planilha criada automaticamente.
 *   - SHEET_NAME: nome da aba. Padrão: "Usuarios".
 */

var USER_SHEET_HEADERS = [
  'id',
  'name',
  'cpf',
  'rg',
  'birthDate',
  'motherName',
  'email',
  'phone',
  'address',
  'zipCode',
  'document',
  'username',
  'role',
  'status',
  'createdAt',
  'updatedAt',
  'projects',
  'password',
  'documentFile',
];

/**
 * Estrutura usada pelas primeiras versões. Serve para migrar automaticamente
 * a planilha sem perder os cadastros já existentes.
 */
var LEGACY_USER_SHEET_HEADERS = [
  'id',
  'name',
  'email',
  'username',
  'role',
  'status',
  'department',
  'phone',
  'notes',
  'createdAt',
  'updatedAt',
];

var UserRepository = {
  findAll: function () {
    var sheet = getSheet_();
    var lastRow = sheet.getLastRow();

    if (lastRow < 2) {
      return [];
    }

    var values = sheet
      .getRange(2, 1, lastRow - 1, USER_SHEET_HEADERS.length)
      .getValues();

    return values
      .filter(function (row) {
        return row[0] !== '' && row[0] !== null;
      })
      .map(rowToUser_);
  },

  append: function (user) {
    var sheet = getSheet_();
    sheet.appendRow(userToRow_(user));
  },

  updateAt: function (rowIndex, user) {
    var sheet = getSheet_();
    sheet
      .getRange(rowIndex, 1, 1, USER_SHEET_HEADERS.length)
      .setValues([userToRow_(user)]);
  },

  deleteAt: function (rowIndex) {
    var sheet = getSheet_();
    sheet.deleteRow(rowIndex);
  },

  /**
   * Retorna o índice real da linha na planilha (1-based) ou -1.
   */
  findRowIndexById: function (id) {
    var sheet = getSheet_();
    var lastRow = sheet.getLastRow();

    if (lastRow < 2) {
      return -1;
    }

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();

    for (var index = 0; index < ids.length; index += 1) {
      if (String(ids[index][0]) === String(id)) {
        return index + 2;
      }
    }

    return -1;
  },
};

function getSheet_() {
  var properties = PropertiesService.getScriptProperties();
  var spreadsheetId = properties.getProperty('SPREADSHEET_ID');
  var sheetName = properties.getProperty('SHEET_NAME') || 'Usuarios';
  var spreadsheet;

  if (spreadsheetId) {
    try {
      spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    } catch (error) {
      throw new ApiError_(
        'CONFIG',
        'A planilha definida em SPREADSHEET_ID não foi encontrada ou não está acessível. Corrija o ID ou remova essa propriedade para que uma nova planilha seja criada automaticamente.'
      );
    }
  } else {
    spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

    if (spreadsheet) {
      // Script vinculado a uma planilha: reaproveita a planilha ativa.
      properties.setProperty('SPREADSHEET_ID', spreadsheet.getId());
    } else {
      // Script independente e sem planilha configurada: cria uma nova.
      spreadsheet = createSpreadsheet_();
    }
  }

  var sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }

  ensureHeaders_(sheet);

  return sheet;
}

/**
 * Cria a planilha padrão, cria a aba de usuários e salva o ID nas
 * propriedades do script para reutilização nas próximas execuções.
 */
function createSpreadsheet_() {
  var properties = PropertiesService.getScriptProperties();
  var title =
    properties.getProperty('SPREADSHEET_TITLE') ||
    'ZTE - Gerenciamento de Contas';
  var sheetName = properties.getProperty('SHEET_NAME') || 'Usuarios';

  var spreadsheet = SpreadsheetApp.create(title);
  var defaultSheet = spreadsheet.getSheets()[0];
  var userSheet = spreadsheet.insertSheet(sheetName);

  // Remove somente a aba padrão criada junto com a planilha, se estiver vazia.
  if (
    defaultSheet &&
    defaultSheet.getSheetId() !== userSheet.getSheetId() &&
    defaultSheet.getLastRow() === 0
  ) {
    spreadsheet.deleteSheet(defaultSheet);
  }

  ensureHeaders_(userSheet);
  properties.setProperty('SPREADSHEET_ID', spreadsheet.getId());
  Logger.log(
    'Planilha criada automaticamente: ' +
      spreadsheet.getName() +
      ' — ' +
      spreadsheet.getUrl()
  );

  return spreadsheet;
}

/**
 * Execute esta função uma vez no editor do Apps Script para autorizar a
 * criação da planilha (se necessário) e visualizar a URL gerada.
 */
function criarPlanilhaAgora() {
  var properties = PropertiesService.getScriptProperties();
  var spreadsheetId = properties.getProperty('SPREADSHEET_ID');

  if (spreadsheetId) {
    var existing = SpreadsheetApp.openById(spreadsheetId);
    Logger.log('Planilha já configurada: ' + existing.getUrl());
    return existing.getUrl();
  }

  var created = createSpreadsheet_();
  Logger.log('Planilha criada: ' + created.getUrl());
  return created.getUrl();
}

function ensureHeaders_(sheet) {
  var headerRange = sheet.getRange(1, 1, 1, USER_SHEET_HEADERS.length);
  var currentHeaders = headerRange.getValues()[0].map(function (value) {
    return String(value).trim();
  });

  var isEmpty = currentHeaders.every(function (value) {
    return value === '';
  });

  if (isEmpty) {
    formatHeader_(sheet);
    return;
  }

  if (headersMatch_(currentHeaders, USER_SHEET_HEADERS)) {
    return;
  }

  if (headersMatch_(currentHeaders, LEGACY_USER_SHEET_HEADERS)) {
    migrateLegacySheet_(sheet);
    return;
  }

  var missingHeaders = getMissingHeaders_(currentHeaders);

  if (missingHeaders && missingHeaders.length > 0) {
    appendMissingColumns_(sheet, missingHeaders);
    return;
  }

  throw new ApiError_(
    'CONFIG',
    'Os cabeçalhos da aba "' +
      sheet.getName() +
      '" não correspondem ao esperado: ' +
      USER_SHEET_HEADERS.join(', ') +
      '.'
  );
}

function headersMatch_(actualHeaders, expectedHeaders) {
  var matchesExpected = expectedHeaders.every(function (header, index) {
    return actualHeaders[index] === header;
  });

  if (!matchesExpected) {
    return false;
  }

  // Ignora colunas vazias extras à direita (planilhas antigas tinham menos
  // colunas que a estrutura atual).
  return actualHeaders
    .slice(expectedHeaders.length)
    .every(function (value) {
      return value === '';
    });
}

/**
 * Descobre quais colunas novas faltam em uma planilha cujos cabeçalhos são um
 * prefixo da estrutura atual. Retorna null se a estrutura não for compatível.
 */
function getMissingHeaders_(actualHeaders) {
  var lastFilledIndex = -1;

  for (var index = 0; index < actualHeaders.length; index += 1) {
    if (actualHeaders[index] !== '') {
      lastFilledIndex = index;
    }
  }

  if (lastFilledIndex === -1) {
    return [];
  }

  if (lastFilledIndex >= USER_SHEET_HEADERS.length) {
    return null;
  }

  for (var position = 0; position <= lastFilledIndex; position += 1) {
    if (actualHeaders[position] !== USER_SHEET_HEADERS[position]) {
      return null;
    }
  }

  return USER_SHEET_HEADERS.slice(lastFilledIndex + 1);
}

function appendMissingColumns_(sheet, missingHeaders) {
  var lastRow = sheet.getLastRow();

  missingHeaders.forEach(function (headerName) {
    var column = USER_SHEET_HEADERS.indexOf(headerName) + 1;
    var defaultValue = headerName === 'projects' ? '[]' : '';

    sheet.getRange(1, column).setValue(headerName);

    if (lastRow >= 2) {
      var values = [];

      for (var row = 2; row <= lastRow; row += 1) {
        values.push([defaultValue]);
      }

      sheet
        .getRange(2, column, lastRow - 1, 1)
        .setValues(values);
    }
  });

  formatHeader_(sheet);
  Logger.log(
    'Aba "' +
      sheet.getName() +
      '" atualizada com as colunas: ' +
      missingHeaders.join(', ') +
      ' (' +
      Math.max(lastRow - 1, 0) +
      ' registro(s) preservado(s)).'
  );
}

function migrateLegacySheet_(sheet) {
  var lastRow = sheet.getLastRow();
  var legacyRows = [];

  if (lastRow >= 2) {
    legacyRows = sheet
      .getRange(2, 1, lastRow - 1, LEGACY_USER_SHEET_HEADERS.length)
      .getValues()
      .filter(function (row) {
        return row[0] !== '' && row[0] !== null;
      });
  }

  var migratedRows = legacyRows.map(function (row) {
    var record = {};

    LEGACY_USER_SHEET_HEADERS.forEach(function (header, index) {
      record[header] = row[index];
    });

    return USER_SHEET_HEADERS.map(function (header) {
      return Object.prototype.hasOwnProperty.call(record, header)
        ? record[header]
        : '';
    });
  });

  formatHeader_(sheet);

  if (migratedRows.length > 0) {
    sheet
      .getRange(2, 1, migratedRows.length, USER_SHEET_HEADERS.length)
      .setValues(migratedRows);
  }

  Logger.log(
    'Aba "' +
      sheet.getName() +
      '" migrada para o novo cadastro de usuários (' +
      migratedRows.length +
      ' registro(s) preservado(s)).'
  );
}

function formatHeader_(sheet) {
  var headerRange = sheet.getRange(1, 1, 1, USER_SHEET_HEADERS.length);
  headerRange.setValues([USER_SHEET_HEADERS]);
  headerRange.setFontWeight('bold');
  sheet.setFrozenRows(1);

  var maxRows = Math.max(sheet.getMaxRows(), 2);
  var birthDateColumn = USER_SHEET_HEADERS.indexOf('birthDate') + 1;
  var createdAtColumn = USER_SHEET_HEADERS.indexOf('createdAt') + 1;
  var projectsColumn = USER_SHEET_HEADERS.indexOf('projects') + 1;
  var passwordColumn = USER_SHEET_HEADERS.indexOf('password') + 1;
  var documentFileColumn =
    USER_SHEET_HEADERS.indexOf('documentFile') + 1;

  // Mantém datas, timestamps, projetos, senha e metadados como texto.
  sheet.getRange(1, birthDateColumn, maxRows, 1).setNumberFormat('@');
  sheet.getRange(1, createdAtColumn, maxRows, 2).setNumberFormat('@');
  sheet.getRange(1, projectsColumn, maxRows, 1).setNumberFormat('@');
  sheet.getRange(1, passwordColumn, maxRows, 1).setNumberFormat('@');
  sheet
    .getRange(1, documentFileColumn, maxRows, 1)
    .setNumberFormat('@');
}

function userToRow_(user) {
  return [
    user.id,
    user.name,
    user.cpf,
    user.rg,
    user.birthDate,
    user.motherName,
    user.email,
    user.phone,
    user.address,
    user.zipCode,
    user.document,
    user.username,
    user.role,
    user.status,
    user.createdAt,
    user.updatedAt,
    JSON.stringify(user.projects || []),
    user.password || '',
    user.documentFile ? JSON.stringify(user.documentFile) : '',
  ];
}

function rowToUser_(row) {
  return {
    id: asString_(row[0]),
    name: asString_(row[1]),
    cpf: asString_(row[2]),
    rg: asString_(row[3]),
    birthDate: asDateOnlyString_(row[4]),
    motherName: asString_(row[5]),
    email: asString_(row[6]),
    phone: asString_(row[7]),
    address: asString_(row[8]),
    zipCode: asString_(row[9]),
    document: asString_(row[10]),
    username: asString_(row[11]),
    role: asString_(row[12]),
    status: asString_(row[13]),
    createdAt: asIsoString_(row[14]),
    updatedAt: asIsoString_(row[15]),
    projects: parseProjects_(row[16]),
    password:
      row[17] === null || row[17] === undefined ? '' : String(row[17]),
    documentFile: parseDocumentFile_(row[18]),
  };
}

function parseDocumentFile_(value) {
  if (!value) {
    return null;
  }

  var parsed = value;

  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      return null;
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  var id = String(parsed.id || '').trim();

  if (!id) {
    return null;
  }

  return {
    id: id,
    name: String(parsed.name || '').trim(),
    mimeType: String(parsed.mimeType || ''),
    size: Number(parsed.size || 0),
    uploadedAt: String(parsed.uploadedAt || ''),
  };
}

function parseProjects_(value) {
  if (!value) {
    return [];
  }

  var parsed = value;

  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      return [];
    }
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map(function (project, index) {
      if (!project || typeof project !== 'object') {
        return null;
      }

      return {
        id: String(project.id || 'project-' + index),
        name: String(project.name || '').trim(),
        validUntil: String(project.validUntil || '').slice(0, 10),
      };
    })
    .filter(function (project) {
      return project && project.name !== '';
    });
}

function asString_(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

function asIsoString_(value) {
  if (!value) {
    return '';
  }

  if (Object.prototype.toString.call(value) === '[object Date]') {
    return value.toISOString();
  }

  return String(value);
}

function asDateOnlyString_(value) {
  if (!value) {
    return '';
  }

  if (Object.prototype.toString.call(value) === '[object Date]') {
    return Utilities.formatDate(
      value,
      Session.getScriptTimeZone(),
      'yyyy-MM-dd'
    );
  }

  return String(value).slice(0, 10);
}
