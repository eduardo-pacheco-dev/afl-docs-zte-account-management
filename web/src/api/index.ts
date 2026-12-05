import { apiConfig } from '../config';
import { createAppsScriptRepository } from './appsScriptRepository';
import { createGoogleAppsScriptRepository } from './googleAppsScriptRepository';
import { isGoogleAppsScriptRuntime } from './googleRuntime';
import { createMockRepository } from './mockRepository';
import type { UserRepository } from './types';

export function createUserRepository(): UserRepository {
  if (apiConfig.forceMock) {
    return createMockRepository();
  }

  // Quando a própria interface é servida pelo Apps Script, usa
  // google.script.run. Não precisa de URL, token nem CORS.
  if (isGoogleAppsScriptRuntime()) {
    return createGoogleAppsScriptRepository();
  }

  if (!apiConfig.url) {
    return createMockRepository();
  }

  return createAppsScriptRepository();
}
