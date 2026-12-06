import type {
  DocumentFileContent,
  User,
  UserDocumentFile,
  UserInput,
} from '../types/user';
import {
  fileToBase64,
  resolveDocumentMimeType,
} from '../utils/file';
import { runGoogleScript } from './googleRuntime';
import type { UserRepository } from './types';

/**
 * Repositório usado quando a interface é servida pelo próprio Apps Script.
 * A comunicação ocorre por google.script.run, sem fetch, token ou CORS.
 */
export class GoogleAppsScriptRepository implements UserRepository {
  list(): Promise<User[]> {
    return runGoogleScript<User[]>('apiList');
  }

  create(input: UserInput): Promise<User> {
    return runGoogleScript<User>('apiCreate', input);
  }

  update(id: string, input: UserInput): Promise<User> {
    return runGoogleScript<User>('apiUpdate', id, input);
  }

  remove(id: string): Promise<User> {
    return runGoogleScript<User>('apiDelete', id);
  }

  async uploadDocument(file: File): Promise<UserDocumentFile> {
    const dataBase64 = await fileToBase64(file);

    return runGoogleScript<UserDocumentFile>(
      'apiUploadDocument',
      dataBase64,
      file.name,
      resolveDocumentMimeType(file)
    );
  }

  getDocumentFile(id: string): Promise<DocumentFileContent> {
    return runGoogleScript<DocumentFileContent>('apiGetDocumentFile', id);
  }
}

export function createGoogleAppsScriptRepository(): UserRepository {
  return new GoogleAppsScriptRepository();
}
