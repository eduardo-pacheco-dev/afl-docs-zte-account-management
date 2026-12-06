import type {
  DocumentFileContent,
  User,
  UserDocumentFile,
  UserInput,
} from '../types/user';
import { apiConfig } from '../config';
import {
  fileToBase64,
  resolveDocumentMimeType,
} from '../utils/file';
import { ApiClientError, type UserRepository } from './types';

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

const REQUEST_TIMEOUT_MS = 25_000;

export class AppsScriptUserRepository implements UserRepository {
  private readonly url: string;
  private readonly token: string;

  constructor(url: string, token: string) {
    this.url = url;
    this.token = token;
  }

  list(): Promise<User[]> {
    return this.request<User[]>('list');
  }

  create(input: UserInput): Promise<User> {
    return this.request<User>('create', input);
  }

  update(id: string, input: UserInput): Promise<User> {
    return this.request<User>('update', { ...input, id });
  }

  remove(id: string): Promise<User> {
    return this.request<User>('delete', { id });
  }

  async uploadDocument(file: File): Promise<UserDocumentFile> {
    const dataBase64 = await fileToBase64(file);

    return this.request<UserDocumentFile>('uploadDocument', {
      dataBase64,
      fileName: file.name,
      mimeType: resolveDocumentMimeType(file),
    });
  }

  getDocumentFile(id: string): Promise<DocumentFileContent> {
    return this.request<DocumentFileContent>('getDocumentFile', { id });
  }

  private async request<T>(action: string, payload: unknown = {}): Promise<T> {
    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    let response: Response;

    try {
      response = await fetch(this.url, {
        method: 'POST',
        // "text/plain" evita o preflight de CORS, que o Apps Script não trata.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action,
          token: this.token,
          payload,
        }),
        redirect: 'follow',
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiClientError(
          'O servidor demorou demais para responder. Tente novamente.',
          'TIMEOUT'
        );
      }

      throw new ApiClientError(
        'Não foi possível conectar à API. Verifique a URL publicada do Apps Script e a conexão de rede.',
        'NETWORK'
      );
    } finally {
      window.clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new ApiClientError(
        `A API respondeu com o status ${response.status}. Verifique a implantação do Web App.`,
        'HTTP_ERROR'
      );
    }

    let envelope: ApiEnvelope<T>;

    try {
      envelope = (await response.json()) as ApiEnvelope<T>;
    } catch {
      throw new ApiClientError(
        'A resposta da API não é um JSON válido. Verifique a implantação do Web App.',
        'INVALID_RESPONSE'
      );
    }

    if (!envelope.ok) {
      throw new ApiClientError(
        envelope.error?.message ?? 'A API retornou um erro inesperado.',
        envelope.error?.code ?? 'API_ERROR'
      );
    }

    return envelope.data as T;
  }
}

export function createAppsScriptRepository(): UserRepository {
  return new AppsScriptUserRepository(apiConfig.url, apiConfig.token);
}
