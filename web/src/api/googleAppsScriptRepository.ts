import type { User, UserInput } from '../types/user';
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
}

export function createGoogleAppsScriptRepository(): UserRepository {
  return new GoogleAppsScriptRepository();
}
