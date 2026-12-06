export const USER_ROLES = [
  'Administrador',
  'Supervisor',
  'Operador',
  'Auditor',
  'Visualizador',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['Ativo', 'Inativo', 'Bloqueado'] as const;

export type UserStatus = (typeof USER_STATUSES)[number];

export interface UserProject {
  id: string;
  name: string;
  validUntil: string;
}

export interface UserDocumentFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface DocumentFileContent {
  name: string;
  mimeType: string;
  dataBase64: string;
}

export interface User {
  id: string;
  name: string;
  cpf: string;
  rg: string;
  birthDate: string;
  motherName: string;
  email: string;
  phone: string;
  address: string;
  zipCode: string;
  document: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  projects: UserProject[];
  password: string;
  documentFile: UserDocumentFile | null;
  createdAt: string;
  updatedAt: string;
}

export type UserInput = Omit<User, 'id' | 'createdAt' | 'updatedAt'>;

export type StatusFilter = 'all' | UserStatus;
export type RoleFilter = 'all' | UserRole;
