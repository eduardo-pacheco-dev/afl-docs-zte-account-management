/**
 * Regras de negócio de contas de usuário da plataforma ZTE.
 */

var USER_ROLES = [
  'Administrador',
  'Supervisor',
  'Operador',
  'Auditor',
  'Visualizador',
];

var USER_STATUSES = ['Ativo', 'Inativo', 'Bloqueado'];

var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,60}$/;
var ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
var BR_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;

var UserService = {
  list: function () {
    return UserRepository.findAll().sort(function (a, b) {
      return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
    });
  },

  create: function (input) {
    return withScriptLock_(function () {
      var normalized = normalizeUserInput_(input);
      var existingUsers = UserRepository.findAll();

      assertUniqueUser_(existingUsers, normalized, null);

      var now = new Date().toISOString();
      var user = {
        id: Utilities.getUuid(),
        name: normalized.name,
        cpf: normalized.cpf,
        rg: normalized.rg,
        birthDate: normalized.birthDate,
        motherName: normalized.motherName,
        email: normalized.email,
        phone: normalized.phone,
        address: normalized.address,
        zipCode: normalized.zipCode,
        document: normalized.document,
        username: normalized.username,
        role: normalized.role,
        status: normalized.status,
        projects: normalized.projects,
        password: normalized.password,
        documentFile: normalized.documentFile,
        createdAt: now,
        updatedAt: now,
      };

      UserRepository.append(user);

      return user;
    });
  },

  update: function (id, input) {
    if (!id) {
      throw new ApiError_('VALIDATION', 'Informe o identificador do usuário.');
    }

    return withScriptLock_(function () {
      var rowIndex = UserRepository.findRowIndexById(id);

      if (rowIndex === -1) {
        throw new ApiError_('NOT_FOUND', 'Usuário não encontrado.');
      }

      var existingUsers = UserRepository.findAll();
      var current = existingUsers.filter(function (user) {
        return user.id === String(id);
      })[0];

      if (!current) {
        throw new ApiError_('NOT_FOUND', 'Usuário não encontrado.');
      }

      var normalized = normalizeUserInput_(input);
      assertUniqueUser_(existingUsers, normalized, String(id));

      var user = {
        id: current.id,
        name: normalized.name,
        cpf: normalized.cpf,
        rg: normalized.rg,
        birthDate: normalized.birthDate,
        motherName: normalized.motherName,
        email: normalized.email,
        phone: normalized.phone,
        address: normalized.address,
        zipCode: normalized.zipCode,
        document: normalized.document,
        username: normalized.username,
        role: normalized.role,
        status: normalized.status,
        projects: normalized.projects,
        password: normalized.password,
        documentFile: normalized.documentFile,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      };

      UserRepository.updateAt(rowIndex, user);

      return user;
    });
  },

  remove: function (id) {
    if (!id) {
      throw new ApiError_('VALIDATION', 'Informe o identificador do usuário.');
    }

    return withScriptLock_(function () {
      var rowIndex = UserRepository.findRowIndexById(id);

      if (rowIndex === -1) {
        throw new ApiError_('NOT_FOUND', 'Usuário não encontrado.');
      }

      var removed = UserRepository.findAll().filter(function (user) {
        return user.id === String(id);
      })[0];

      UserRepository.deleteAt(rowIndex);

      return removed || { id: String(id) };
    });
  },
};

function normalizeUserInput_(input) {
  var data = input || {};

  var name = requireText_(data.name, 'nome completo', 2, 120);
  var cpf = normalizeCpf_(data.cpf);
  var rg = requireText_(data.rg, 'RG', 3, 30);
  var birthDate = normalizeBirthDate_(data.birthDate);
  var motherName = requireText_(data.motherName, 'nome da mãe', 2, 120);
  var email = requireText_(data.email, 'e-mail', 5, 160).toLowerCase();
  var phone = requireText_(data.phone, 'telefone de contato', 8, 40);
  var address = requireText_(data.address, 'endereço completo', 5, 300);
  var zipCode = normalizeZipCode_(data.zipCode);
  var document = requireText_(data.document, 'CNH ou RG com CPF', 3, 120);
  var username = requireText_(data.username, 'login', 3, 60);
  var role = requireText_(data.role, 'perfil', 1, 40);
  var status = requireText_(data.status, 'status', 1, 20);
  var projects = normalizeProjects_(data.projects);
  var password = normalizePassword_(data.password);
  var documentFile = normalizeDocumentFile_(data.documentFile);

  if (!EMAIL_PATTERN.test(email)) {
    throw new ApiError_(
      'VALIDATION',
      'Informe um endereço de e-mail válido.'
    );
  }

  if (!USERNAME_PATTERN.test(username)) {
    throw new ApiError_(
      'VALIDATION',
      'O login deve ter de 3 a 60 caracteres e usar apenas letras, números, ponto, hífen ou sublinhado.'
    );
  }

  if (USER_ROLES.indexOf(role) === -1) {
    throw new ApiError_(
      'VALIDATION',
      'Perfil inválido. Valores aceitos: ' + USER_ROLES.join(', ') + '.'
    );
  }

  if (USER_STATUSES.indexOf(status) === -1) {
    throw new ApiError_(
      'VALIDATION',
      'Status inválido. Valores aceitos: ' + USER_STATUSES.join(', ') + '.'
    );
  }

  return {
    name: name,
    cpf: cpf,
    rg: rg,
    birthDate: birthDate,
    motherName: motherName,
    email: email,
    phone: phone,
    address: address,
    zipCode: zipCode,
    document: document,
    username: username,
    role: role,
    status: status,
    projects: projects,
    password: password,
    documentFile: documentFile,
  };
}

function normalizeDocumentFile_(value) {
  if (!value) {
    return null;
  }

  if (typeof value !== 'object') {
    throw new ApiError_(
      'VALIDATION',
      'Os metadados do documento de identidade são inválidos.'
    );
  }

  var id = String(value.id || '').trim();

  if (!id) {
    return null;
  }

  return {
    id: id,
    name: String(value.name || '').trim().slice(0, 255),
    mimeType: String(value.mimeType || '').trim().slice(0, 100),
    size: Number(value.size) || 0,
    uploadedAt: String(value.uploadedAt || ''),
  };
}

function normalizePassword_(value) {
  if (value === null || value === undefined) {
    return '';
  }

  var password = String(value);

  if (!password) {
    return '';
  }

  if (password.length < 6 || password.length > 64) {
    throw new ApiError_(
      'VALIDATION',
      'A senha deve ter entre 6 e 64 caracteres.'
    );
  }

  return password;
}

function normalizeProjects_(value) {
  if (value === null || value === undefined || value === '') {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new ApiError_(
      'VALIDATION',
      'A lista de projetos deve ser um array.'
    );
  }

  if (value.length > 50) {
    throw new ApiError_(
      'VALIDATION',
      'O usuário pode participar de no máximo 50 projetos.'
    );
  }

  var seenIds = {};

  return value.map(function (project) {
    var data = project || {};
    var name = requireText_(data.name, 'nome do projeto', 2, 120);
    var validUntil = normalizeProjectValidity_(data.validUntil);
    var id = data.id ? String(data.id) : Utilities.getUuid();

    if (Object.prototype.hasOwnProperty.call(seenIds, id)) {
      id = Utilities.getUuid();
    }

    seenIds[id] = true;

    return {
      id: id,
      name: name,
      validUntil: validUntil,
    };
  });
}

function normalizeProjectValidity_(value) {
  var text = value === null || value === undefined ? '' : String(value).trim();
  var isoMatch = ISO_DATE_PATTERN.exec(text);
  var brMatch = BR_DATE_PATTERN.exec(text);
  var year;
  var month;
  var day;

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else {
    throw new ApiError_(
      'VALIDATION',
      'Informe a validade do projeto no formato AAAA-MM-DD.'
    );
  }

  var date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    year < 1900
  ) {
    throw new ApiError_(
      'VALIDATION',
      'Informe uma validade de projeto válida.'
    );
  }

  return (
    String(year).padStart(4, '0') +
    '-' +
    String(month).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  );
}

function assertUniqueUser_(users, candidate, ignoredId) {
  var candidateCpf = onlyDigits_(candidate.cpf);

  var duplicateCpf = users.some(function (user) {
    return (
      user.id !== ignoredId &&
      candidateCpf !== '' &&
      onlyDigits_(user.cpf) === candidateCpf
    );
  });

  if (duplicateCpf) {
    throw new ApiError_(
      'CONFLICT',
      'Já existe um usuário cadastrado com este CPF.'
    );
  }

  var duplicateEmail = users.some(function (user) {
    return (
      user.id !== ignoredId &&
      String(user.email).toLowerCase() === candidate.email.toLowerCase()
    );
  });

  if (duplicateEmail) {
    throw new ApiError_(
      'CONFLICT',
      'Já existe um usuário cadastrado com este e-mail.'
    );
  }

  var duplicateUsername = users.some(function (user) {
    return (
      user.id !== ignoredId &&
      String(user.username).toLowerCase() === candidate.username.toLowerCase()
    );
  });

  if (duplicateUsername) {
    throw new ApiError_(
      'CONFLICT',
      'Já existe um usuário cadastrado com este login.'
    );
  }
}

function normalizeCpf_(value) {
  var digits = onlyDigits_(value);

  if (digits.length !== 11 || !isValidCpf_(digits)) {
    throw new ApiError_('VALIDATION', 'Informe um CPF válido.');
  }

  return digits.replace(
    /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
    '$1.$2.$3-$4'
  );
}

function normalizeZipCode_(value) {
  var digits = onlyDigits_(value);

  if (digits.length !== 8) {
    throw new ApiError_('VALIDATION', 'Informe um CEP válido com 8 dígitos.');
  }

  return digits.replace(/^(\d{5})(\d{3})$/, '$1-$2');
}

function normalizeBirthDate_(value) {
  var text = value === null || value === undefined ? '' : String(value).trim();
  var isoMatch = ISO_DATE_PATTERN.exec(text);
  var brMatch = BR_DATE_PATTERN.exec(text);
  var year;
  var month;
  var day;

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else {
    throw new ApiError_(
      'VALIDATION',
      'Informe a data de nascimento no formato AAAA-MM-DD.'
    );
  }

  var date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new ApiError_('VALIDATION', 'Informe uma data de nascimento válida.');
  }

  var today = new Date();
  today.setHours(23, 59, 59, 999);

  if (date > today) {
    throw new ApiError_(
      'VALIDATION',
      'A data de nascimento não pode estar no futuro.'
    );
  }

  if (year < 1900) {
    throw new ApiError_('VALIDATION', 'Informe uma data de nascimento válida.');
  }

  return (
    String(year).padStart(4, '0') +
    '-' +
    String(month).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  );
}

function isValidCpf_(digits) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  var sum = 0;
  var index;

  for (index = 0; index < 9; index += 1) {
    sum += Number(digits[index]) * (10 - index);
  }

  var firstDigit = (sum * 10) % 11;

  if (firstDigit === 10) {
    firstDigit = 0;
  }

  if (firstDigit !== Number(digits[9])) {
    return false;
  }

  sum = 0;

  for (index = 0; index < 10; index += 1) {
    sum += Number(digits[index]) * (11 - index);
  }

  var secondDigit = (sum * 10) % 11;

  if (secondDigit === 10) {
    secondDigit = 0;
  }

  return secondDigit === Number(digits[10]);
}

function onlyDigits_(value) {
  return String(value === null || value === undefined ? '' : value).replace(
    /\D/g,
    ''
  );
}

function requireText_(value, fieldName, minLength, maxLength) {
  var text = value === null || value === undefined ? '' : String(value).trim();

  if (!text) {
    throw new ApiError_('VALIDATION', 'O campo ' + fieldName + ' é obrigatório.');
  }

  if (text.length < minLength) {
    throw new ApiError_(
      'VALIDATION',
      'O campo ' +
        fieldName +
        ' deve ter pelo menos ' +
        minLength +
        ' caracteres.'
    );
  }

  if (text.length > maxLength) {
    throw new ApiError_(
      'VALIDATION',
      'O campo ' +
        fieldName +
        ' deve ter no máximo ' +
        maxLength +
        ' caracteres.'
    );
  }

  return text;
}

function withScriptLock_(callback) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}
