import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Gera apps-script/Index.html com CSS e JS embutidos.
 *
 * O Apps Script não serve arquivos estáticos com hashes; por isso o build
 * inteiro precisa caber em um único HTML para ser entregue pelo HtmlService.
 */
function inlineForAppsScript(): Plugin {
  return {
    name: 'inline-for-apps-script',
    apply: 'build',
    async closeBundle() {
      const distDir = resolve(process.cwd(), 'dist');
      const targetDir = resolve(process.cwd(), '..', 'apps-script');
      const targetFile = resolve(targetDir, 'Index.html');

      let html = await readFile(resolve(distDir, 'index.html'), 'utf8');

      const stylesheetPattern =
        /<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g;

      for (const match of [...html.matchAll(stylesheetPattern)]) {
        const css = await readFile(resolve(distDir, `.${match[1]}`), 'utf8');
        // Função de substituição: evita interpretar "$&", "$1" etc.
        html = html.replace(match[0], () => `<style>\n${css}\n</style>`);
      }

      const scriptPattern =
        /<script[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g;

      for (const match of [...html.matchAll(scriptPattern)]) {
        const js = await readFile(resolve(distDir, `.${match[1]}`), 'utf8');
        const safeJs = js.replace(/<\/script/gi, '<\\/script');
        // Função de substituição: o bundle contém "$&" em expressões regex
        // e o replace com string interpretaria esses padrões.
        html = html.replace(
          match[0],
          () => `<script type="module">\n${safeJs}\n</script>`
        );
      }

      // O favicon externo não existe dentro do Apps Script.
      html = html.replace(/<link[^>]*rel="icon"[^>]*>/g, '');

      html = `<!-- Arquivo gerado por npm run build em web/. Não edite manualmente. -->\n${html}`;

      await mkdir(targetDir, { recursive: true });
      await writeFile(targetFile, html, 'utf8');

      console.log(
        `\nApps Script pronto: apps-script/Index.html (${(
          Buffer.byteLength(html) /
          1024 /
          1024
        ).toFixed(1)} MB)`
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineForAppsScript()],
});
