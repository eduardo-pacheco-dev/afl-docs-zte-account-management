import type {
  DocumentFileContent,
  User,
  UserDocumentFile,
  UserInput,
} from '../types/user';
import { ApiClientError, type UserRepository } from './types';
import { onlyDigits } from '../utils/user';
import {
  fileToDataUrl,
  resolveDocumentMimeType,
} from '../utils/file';

const STORAGE_KEY = 'zte-account-management:users:v5';
const NETWORK_DELAY_MS = 220;

const SEED_USERS: Array<
  Pick<
    User,
    | 'name'
    | 'cpf'
    | 'rg'
    | 'birthDate'
    | 'motherName'
    | 'email'
    | 'phone'
    | 'address'
    | 'zipCode'
    | 'document'
    | 'username'
    | 'role'
    | 'status'
    | 'projects'
    | 'password'
  >
> = [
  {
    name: 'Ana Beatriz Souza',
    cpf: '529.982.247-25',
    rg: '12.345.678-9 SSP/SP',
    birthDate: '1988-03-14',
    motherName: 'Maria Helena Souza',
    email: 'ana.souza@zte.example',
    phone: '+55 11 98888-1010',
    address: 'Av. Paulista, 1000, Bela Vista, São Paulo/SP',
    zipCode: '01310-100',
    document: 'CNH 12345678900',
    username: 'ana.souza',
    role: 'Administrador',
    status: 'Ativo',
    projects: [
      {
        id: 'project-ana-1',
        name: 'Expansão 5G — São Paulo',
        validUntil: '2027-06-30',
      },
      {
        id: 'project-ana-2',
        name: 'Modernização do NOC',
        validUntil: '2027-03-15',
      },
    ],
    password: 'Zte@2026Ana',
  },
  {
    name: 'Bruno Carvalho',
    cpf: '111.444.777-35',
    rg: '23.456.789-0 SSP/RJ',
    birthDate: '1990-07-22',
    motherName: 'Sandra Carvalho',
    email: 'bruno.carvalho@zte.example',
    phone: '+55 11 98888-2020',
    address: 'Rua das Palmeiras, 45, Centro, Rio de Janeiro/RJ',
    zipCode: '20040-020',
    document: 'RG 23.456.789-0 com CPF',
    username: 'bruno.carvalho',
    role: 'Supervisor',
    status: 'Ativo',
    projects: [
      {
        id: 'project-bruno-1',
        name: 'Suporte NOC 2026',
        validUntil: '2027-01-31',
      },
    ],
    password: 'Zte@2026Bruno',
  },
  {
    name: 'Camila Ferreira',
    cpf: '390.533.447-05',
    rg: '34.567.890-1 SSP/MG',
    birthDate: '1995-11-02',
    motherName: 'Patrícia Ferreira',
    email: 'camila.ferreira@zte.example',
    phone: '+55 11 98888-3030',
    address: 'Rua da Bahia, 1200, Lourdes, Belo Horizonte/MG',
    zipCode: '30160-011',
    document: 'CNH 98765432100',
    username: 'camila.ferreira',
    role: 'Operador',
    status: 'Ativo',
    projects: [
      {
        id: 'project-camila-1',
        name: 'Monitoramento de Redes',
        validUntil: '2027-08-31',
      },
      {
        id: 'project-camila-2',
        name: 'Piloto de Campo — Interior',
        validUntil: '2026-11-30',
      },
    ],
    password: 'Zte@2026Camila',
  },
  {
    name: 'Diego Martins',
    cpf: '123.456.789-09',
    rg: '45.678.901-2 SSP/RS',
    birthDate: '1985-01-30',
    motherName: 'Lúcia Martins',
    email: 'diego.martins@zte.example',
    phone: '+55 11 98888-4040',
    address: 'Av. Ipiranga, 6681, Partenon, Porto Alegre/RS',
    zipCode: '90619-900',
    document: 'RG 45.678.901-2 com CPF',
    username: 'diego.martins',
    role: 'Auditor',
    status: 'Inativo',
    projects: [],
    password: '',
  },
  {
    name: 'Elisa Nogueira',
    cpf: '987.654.321-00',
    rg: '56.789.012-3 SSP/PR',
    birthDate: '1998-09-18',
    motherName: 'Regina Nogueira',
    email: 'elisa.nogueira@zte.example',
    phone: '+55 21 97777-4040',
    address: 'Rua XV de Novembro, 300, Centro, Curitiba/PR',
    zipCode: '80020-310',
    document: 'CNH 45678912300',
    username: 'elisa.nogueira',
    role: 'Visualizador',
    status: 'Ativo',
    projects: [
      {
        id: 'project-elisa-1',
        name: 'Planejamento de Capacidade',
        validUntil: '2027-12-31',
      },
    ],
    password: 'Zte@2026Elisa',
  },
  {
    name: 'Felipe Ramos',
    cpf: '862.883.945-30',
    rg: '67.890.123-4 SSP/BA',
    birthDate: '1992-05-06',
    motherName: 'Cláudia Ramos',
    email: 'felipe.ramos@zte.example',
    phone: '+55 31 96666-5050',
    address: 'Av. Sete de Setembro, 500, Vitória, Salvador/BA',
    zipCode: '40080-001',
    document: 'RG 67.890.123-4 com CPF',
    username: 'felipe.ramos',
    role: 'Operador',
    status: 'Bloqueado',
    projects: [
      {
        id: 'project-felipe-1',
        name: 'Field Service — Sudeste',
        validUntil: '2027-02-28',
      },
    ],
    password: 'Zte@2026Felipe',
  },
  {
    name: 'Gabriela Lima',
    cpf: '074.256.391-06',
    rg: '78.901.234-5 SSP/PE',
    birthDate: '1987-12-11',
    motherName: 'Fernanda Lima',
    email: 'gabriela.lima@zte.example',
    phone: '+55 11 98888-6060',
    address: 'Av. Boa Viagem, 800, Boa Viagem, Recife/PE',
    zipCode: '51020-001',
    document: 'CNH 32165498700',
    username: 'gabriela.lima',
    role: 'Supervisor',
    status: 'Ativo',
    projects: [
      {
        id: 'project-gabriela-1',
        name: 'Engenharia de Rede — Nordeste',
        validUntil: '2027-05-31',
      },
      {
        id: 'project-gabriela-2',
        name: 'Comissionamento de Sites',
        validUntil: '2027-09-30',
      },
    ],
    password: 'Zte@2026Gabi',
  },
];

function wait() {
  return new Promise((resolve) => window.setTimeout(resolve, NETWORK_DELAY_MS));
}

function createSeedUsers(): User[] {
  const now = Date.now();

  return SEED_USERS.map((seed, index) => {
    const createdAt = new Date(now - (index + 8) * 86_400_000).toISOString();
    const updatedAt = new Date(now - index * 3_600_000).toISOString();

    return {
      ...seed,
      id: `demo-${index + 1}`,
      documentFile: null,
      createdAt,
      updatedAt,
    };
  });
}

function sortByName(users: User[]): User[] {
  return [...users].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  );
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `user-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Repositório de demonstração: mantém os dados no localStorage do navegador.
 * Serve para rodar a interface sem configurar o Apps Script.
 */
export class MockUserRepository implements UserRepository {
  private memoryFallback: User[] | null = null;
  private documents = new Map<string, DocumentFileContent>();

  async list(): Promise<User[]> {
    await wait();
    return sortByName(this.read());
  }

  async create(input: UserInput): Promise<User> {
    await wait();
    const users = this.read();
    this.assertUnique(users, input, null);

    const now = new Date().toISOString();
    const user: User = {
      ...input,
      id: createId(),
      createdAt: now,
      updatedAt: now,
    };

    this.write([...users, user]);
    return user;
  }

  async update(id: string, input: UserInput): Promise<User> {
    await wait();
    const users = this.read();
    const current = users.find((user) => user.id === id);

    if (!current) {
      throw new ApiClientError('Usuário não encontrado.', 'NOT_FOUND');
    }

    this.assertUnique(users, input, id);

    const updated: User = {
      ...current,
      ...input,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.write(users.map((user) => (user.id === id ? updated : user)));
    return updated;
  }

  async remove(id: string): Promise<User> {
    await wait();
    const users = this.read();
    const removed = users.find((user) => user.id === id);

    if (!removed) {
      throw new ApiClientError('Usuário não encontrado.', 'NOT_FOUND');
    }

    this.write(users.filter((user) => user.id !== id));
    return removed;
  }

  async uploadDocument(file: File): Promise<UserDocumentFile> {
    await wait();
    const dataUrl = await fileToDataUrl(file);
    const separatorIndex = dataUrl.indexOf(',');
    const dataBase64 =
      separatorIndex >= 0 ? dataUrl.slice(separatorIndex + 1) : '';
    const mimeType = resolveDocumentMimeType(file) || file.type;
    const id = createId();
    const documentFile: UserDocumentFile = {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    };

    this.documents.set(id, {
      name: file.name,
      mimeType,
      dataBase64,
    });

    return documentFile;
  }

  async getDocumentFile(id: string): Promise<DocumentFileContent> {
    await wait();
    const documentFile = this.documents.get(id);

    if (!documentFile) {
      throw new ApiClientError(
        'O arquivo não está disponível no modo demonstração após recarregar a página.',
        'NOT_FOUND'
      );
    }

    return documentFile;
  }

  private assertUnique(
    users: User[],
    input: UserInput,
    ignoredId: string | null
  ) {
    const cpf = onlyDigits(input.cpf);
    const duplicatedCpf = users.some(
      (user) => user.id !== ignoredId && onlyDigits(user.cpf) === cpf
    );

    if (duplicatedCpf) {
      throw new ApiClientError(
        'Já existe um usuário cadastrado com este CPF.',
        'CONFLICT'
      );
    }

    const duplicatedEmail = users.some(
      (user) =>
        user.id !== ignoredId &&
        user.email.toLowerCase() === input.email.trim().toLowerCase()
    );

    if (duplicatedEmail) {
      throw new ApiClientError(
        'Já existe um usuário cadastrado com este e-mail.',
        'CONFLICT'
      );
    }

    const duplicatedUsername = users.some(
      (user) =>
        user.id !== ignoredId &&
        user.username.toLowerCase() === input.username.trim().toLowerCase()
    );

    if (duplicatedUsername) {
      throw new ApiClientError(
        'Já existe um usuário cadastrado com este login.',
        'CONFLICT'
      );
    }
  }

  private read(): User[] {
    if (this.memoryFallback) {
      return structuredClone(this.memoryFallback);
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);

      if (!raw) {
        const seeded = createSeedUsers();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }

      const parsed = JSON.parse(raw) as User[];
      return Array.isArray(parsed) ? parsed : createSeedUsers();
    } catch {
      this.memoryFallback = createSeedUsers();
      return structuredClone(this.memoryFallback);
    }
  }

  private write(users: User[]) {
    if (this.memoryFallback) {
      this.memoryFallback = users;
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    } catch {
      this.memoryFallback = users;
    }
  }
}

export function createMockRepository(): UserRepository {
  return new MockUserRepository();
}
