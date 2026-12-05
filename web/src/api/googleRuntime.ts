export interface GoogleScriptRunner {
  withSuccessHandler(callback: (value: unknown) => void): GoogleScriptRunner;
  withFailureHandler(callback: (error: Error) => void): GoogleScriptRunner;
}

declare global {
  interface Window {
    google?: {
      script?: {
        run?: GoogleScriptRunner;
      };
    };
  }
}

export function isGoogleAppsScriptRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.google?.script?.run)
  );
}

interface ApiEnvelope<T> {
  ok?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

/**
 * Executa uma função do Apps Script usando google.script.run.
 * Esse caminho é usado quando o próprio Apps Script serve a interface,
 * eliminando a necessidade de URL publicada, token e CORS.
 */
export function runGoogleScript<T>(
  method: string,
  ...args: unknown[]
): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = window.google?.script?.run;

    if (!run) {
      reject(
        new Error(
          'O ambiente do Google Apps Script não está disponível nesta página.'
        )
      );
      return;
    }

    const runner = run
      .withSuccessHandler((value: unknown) => {
        const envelope = value as ApiEnvelope<T> | null;

        if (
          !envelope ||
          typeof envelope !== 'object' ||
          typeof envelope.ok !== 'boolean'
        ) {
          reject(
            new Error(
              'O Apps Script retornou uma resposta inválida. Verifique se a versão publicada está atualizada.'
            )
          );
          return;
        }

        if (!envelope.ok) {
          const error = new Error(
            envelope.error?.message ?? 'Erro inesperado no Apps Script.'
          );
          error.name = envelope.error?.code ?? 'APPS_SCRIPT_ERROR';
          reject(error);
          return;
        }

        resolve(envelope.data as T);
      })
      .withFailureHandler((error: Error) => {
        reject(
          new Error(
            error?.message ||
              'Não foi possível executar a função no Apps Script.'
          )
        );
      });

    const callable = (
      runner as unknown as Record<string, (...fnArgs: unknown[]) => void>
    )[method];

    if (typeof callable !== 'function') {
      reject(
        new Error(
          `A função "${method}" não foi encontrada no Apps Script. Faça o push do back-end e publique uma nova versão.`
        )
      );
      return;
    }

    callable.apply(runner, args);
  });
}
