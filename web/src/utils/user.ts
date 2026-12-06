import type {
  RoleFilter,
  StatusFilter,
  User,
  UserInput,
  UserStatus,
} from '../types/user';
import { USER_ROLES, USER_STATUSES } from '../types/user';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,60}$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface UserStats {
  total: number;
  active: number;
  blocked: number;
  admins: number;
}

export type UserFormErrors = Partial<Record<keyof UserInput, string>>;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length > 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(
      6,
      9
    )}-${digits.slice(9)}`;
  }

  if (digits.length > 6) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }

  if (digits.length > 3) {
    return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  }

  return digits;
}

export function formatZipCode(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);

  if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  return digits;
}

export function isValidCpf(value: string): boolean {
  const digits = onlyDigits(value);

  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  let sum = 0;

  for (let index = 0; index < 9; index += 1) {
    sum += Number(digits[index]) * (10 - index);
  }

  let firstDigit = (sum * 10) % 11;
  firstDigit = firstDigit === 10 ? 0 : firstDigit;

  if (firstDigit !== Number(digits[9])) {
    return false;
  }

  sum = 0;

  for (let index = 0; index < 10; index += 1) {
    sum += Number(digits[index]) * (11 - index);
  }

  let secondDigit = (sum * 10) % 11;
  secondDigit = secondDigit === 10 ? 0 : secondDigit;

  return secondDigit === Number(digits[10]);
}

export function parseDateOnly(value: string): Date | undefined {
  const match = ISO_DATE_PATTERN.exec(value);

  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
}

export function toIsoDateOnly(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function isProjectExpired(validUntil: string): boolean {
  const date = parseDateOnly(validUntil);

  if (!date) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return date < today;
}

export function formatDateOnlyForDisplay(value: string): string {
  const date = parseDateOnly(value);

  if (!date) {
    return '—';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
  }).format(date);
}

function isValidBirthDate(value: string): boolean {
  const date = parseDateOnly(value);

  if (!date) {
    return false;
  }

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  return date <= today && date.getFullYear() >= 1900;
}

export function filterUsers(
  users: User[],
  search: string,
  status: StatusFilter,
  role: RoleFilter
): User[] {
  const term = normalizeText(search);

  return users.filter((user) => {
    const matchesStatus = status === 'all' || user.status === status;
    const matchesRole = role === 'all' || user.role === role;

    if (!matchesStatus || !matchesRole) {
      return false;
    }

    if (!term) {
      return true;
    }

    const haystack = normalizeText(
      [
        user.name,
        user.cpf,
        user.rg,
        user.motherName,
        user.email,
        user.phone,
        user.address,
        user.zipCode,
        user.document,
        user.username,
        user.role,
        user.status,
        user.projects.map((project) => project.name).join(' '),
        onlyDigits(user.cpf),
        onlyDigits(user.zipCode),
        onlyDigits(user.phone),
      ].join(' ')
    );

    return haystack.includes(term);
  });
}

export function computeStats(users: User[]): UserStats {
  return users.reduce<UserStats>(
    (stats, user) => ({
      total: stats.total + 1,
      active: stats.active + (user.status === 'Ativo' ? 1 : 0),
      blocked: stats.blocked + (user.status === 'Bloqueado' ? 1 : 0),
      admins: stats.admins + (user.role === 'Administrador' ? 1 : 0),
    }),
    { total: 0, active: 0, blocked: 0, admins: 0 }
  );
}

export function validateUserInput(
  values: UserInput,
  users: User[],
  editingId: string | null
): UserFormErrors {
  const errors: UserFormErrors = {};

  const name = values.name.trim();
  const cpf = onlyDigits(values.cpf);
  const rg = values.rg.trim();
  const motherName = values.motherName.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const address = values.address.trim();
  const zipCode = onlyDigits(values.zipCode);
  const document = values.document.trim();
  const username = values.username.trim();

  if (!name) {
    errors.name = 'Informe o nome completo do usuário.';
  } else if (name.length < 2) {
    errors.name = 'O nome deve ter pelo menos 2 caracteres.';
  } else if (name.length > 120) {
    errors.name = 'O nome deve ter no máximo 120 caracteres.';
  }

  if (!cpf) {
    errors.cpf = 'Informe o CPF.';
  } else if (!isValidCpf(cpf)) {
    errors.cpf = 'Informe um CPF válido.';
  } else {
    const duplicatedCpf = users.some(
      (user) => user.id !== editingId && onlyDigits(user.cpf) === cpf
    );

    if (duplicatedCpf) {
      errors.cpf = 'Já existe um usuário com este CPF.';
    }
  }

  if (!rg) {
    errors.rg = 'Informe o RG.';
  } else if (rg.length < 3) {
    errors.rg = 'O RG deve ter pelo menos 3 caracteres.';
  } else if (rg.length > 30) {
    errors.rg = 'O RG deve ter no máximo 30 caracteres.';
  }

  if (!values.birthDate) {
    errors.birthDate = 'Informe a data de nascimento.';
  } else if (!isValidBirthDate(values.birthDate)) {
    errors.birthDate = 'Informe uma data de nascimento válida.';
  }

  if (!motherName) {
    errors.motherName = 'Informe o nome da mãe.';
  } else if (motherName.length < 2) {
    errors.motherName = 'O nome da mãe deve ter pelo menos 2 caracteres.';
  } else if (motherName.length > 120) {
    errors.motherName = 'O nome da mãe deve ter no máximo 120 caracteres.';
  }

  if (!phone) {
    errors.phone = 'Informe o telefone de contato.';
  } else if (phone.length < 8) {
    errors.phone = 'Informe um telefone de contato válido.';
  } else if (phone.length > 40) {
    errors.phone = 'O telefone deve ter no máximo 40 caracteres.';
  }

  if (!email) {
    errors.email = 'Informe o e-mail.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Informe um endereço de e-mail válido.';
  } else {
    const duplicatedEmail = users.some(
      (user) =>
        user.id !== editingId &&
        user.email.toLowerCase() === email.toLowerCase()
    );

    if (duplicatedEmail) {
      errors.email = 'Já existe um usuário com este e-mail.';
    }
  }

  if (!address) {
    errors.address = 'Informe o endereço completo.';
  } else if (address.length < 5) {
    errors.address = 'O endereço deve ter pelo menos 5 caracteres.';
  } else if (address.length > 300) {
    errors.address = 'O endereço deve ter no máximo 300 caracteres.';
  }

  if (!zipCode) {
    errors.zipCode = 'Informe o CEP.';
  } else if (zipCode.length !== 8) {
    errors.zipCode = 'Informe um CEP válido com 8 dígitos.';
  }

  if (!document) {
    errors.document = 'Informe a CNH ou o RG com CPF.';
  } else if (document.length < 3) {
    errors.document = 'O documento deve ter pelo menos 3 caracteres.';
  } else if (document.length > 120) {
    errors.document = 'O documento deve ter no máximo 120 caracteres.';
  }

  if (!username) {
    errors.username = 'Informe o login de acesso.';
  } else if (!USERNAME_PATTERN.test(username)) {
    errors.username =
      'Use de 3 a 60 caracteres: letras, números, ponto, hífen ou sublinhado.';
  } else {
    const duplicatedUsername = users.some(
      (user) =>
        user.id !== editingId &&
        user.username.toLowerCase() === username.toLowerCase()
    );

    if (duplicatedUsername) {
      errors.username = 'Já existe um usuário com este login.';
    }
  }

  if (!USER_ROLES.includes(values.role)) {
    errors.role = 'Selecione um perfil de acesso válido.';
  }

  if (!USER_STATUSES.includes(values.status)) {
    errors.status = 'Selecione um status válido.';
  }

  return errors;
}

export function toUserInput(user: User): UserInput {
  return {
    name: user.name,
    cpf: user.cpf,
    rg: user.rg,
    birthDate: user.birthDate,
    motherName: user.motherName,
    email: user.email,
    phone: user.phone,
    address: user.address,
    zipCode: user.zipCode,
    document: user.document,
    username: user.username,
    role: user.role,
    status: user.status,
    projects: user.projects ?? [],
    password: user.password ?? '',
    documentFile: user.documentFile ?? null,
  };
}

export function emptyUserInput(): UserInput {
  return {
    name: '',
    cpf: '',
    rg: '',
    birthDate: '',
    motherName: '',
    email: '',
    phone: '',
    address: '',
    zipCode: '',
    document: '',
    username: '',
    role: 'Operador',
    status: 'Ativo',
    projects: [],
    password: '',
    documentFile: null,
  };
}

export function formatDateTime(value: string): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function statusTagType(
  status: UserStatus
): 'green' | 'gray' | 'red' {
  switch (status) {
    case 'Ativo':
      return 'green';
    case 'Bloqueado':
      return 'red';
    default:
      return 'gray';
  }
}
