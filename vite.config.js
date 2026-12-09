import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

async function filesIn(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map(entry => entry.isDirectory()
    ? filesIn(resolve(dir, entry.name), `${prefix}${entry.name}/`)
    : `${prefix}${entry.name}`));
  return files.flat().sort();
}

function offlineBuild() {
  let out;
  return {
    name: 'wedding-offline-build',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const source = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
      const files = (await filesIn(out)).filter(file => !['sw.js', 'robots.txt', 'img/share.jpg'].includes(file));
      const hash = createHash('sha256').update(source);
      for (const file of files) hash.update(file).update(await readFile(resolve(out, file)));
      const version = hash.digest('hex').slice(0, 16);
      await writeFile(resolve(out, 'sw.js'), source
        .replace('/* precache */ []', JSON.stringify(files))
        .replace('/* version */ "dev"', JSON.stringify(version)));
    },
  };
}

function shareMetadata() {
  return {
    name: 'wedding-share-metadata',
    apply: 'build',
    transformIndexHtml(html) {
      if (!process.env.WEDDING_SITE_URL) return html;
      const url = new URL(process.env.WEDDING_SITE_URL);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
        throw new Error('WEDDING_SITE_URL must be the final HTTPS site URL without credentials, a query, or a hash.');
      }
      if (!url.pathname.endsWith('/')) url.pathname += '/';
      return html.replace(/(<meta property="og:image" content=")[^"]+/, (_, prefix) => prefix + new URL('img/share.jpg', url).href);
    },
  };
}

export default defineConfig({ base: './', plugins: [shareMetadata(), offlineBuild()] });
