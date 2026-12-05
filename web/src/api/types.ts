import type { User, UserInput } from '../types/user';

export interface UserRepository {
  list(): Promise<User[]>;
  create(input: UserInput): Promise<User>;
  update(id: string, input: UserInput): Promise<User>;
  remove(id: string): Promise<User | void>;
}

export class ApiClientError extends Error {
  readonly code: string;

  constructor(message: string, code = 'UNKNOWN') {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Não foi possível concluir a operação. Tente novamente.';
}
