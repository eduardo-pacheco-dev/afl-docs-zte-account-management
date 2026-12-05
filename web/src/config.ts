/**
 * Configuração do aplicativo.
 *
 * VITE_API_URL: URL opcional do Web App para uso como API REST, quando a
 * interface é hospedada fora do Apps Script.
 * VITE_API_TOKEN: token opcional configurado em API_TOKEN no Apps Script.
 * VITE_USE_MOCK: força o modo de demonstração (localStorage).
 */
import { isGoogleAppsScriptRuntime } from './api/googleRuntime';

const env = import.meta.env;

const apiUrl = String(env.VITE_API_URL ?? '').trim();
const apiToken = String(env.VITE_API_TOKEN ?? '').trim();
const forceMock = String(env.VITE_USE_MOCK ?? '').toLowerCase() === 'true';
const insideAppsScript = isGoogleAppsScriptRuntime();

export const apiConfig = {
  url: apiUrl,
  token: apiToken,
  forceMock,
} as const;

export const isGoogleHosted = insideAppsScript;

export const isMockMode = forceMock || (!apiUrl && !insideAppsScript);

export const APP_NAME = 'Gerenciamento de contas ZTE';
