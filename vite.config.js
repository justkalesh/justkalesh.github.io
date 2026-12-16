import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const partialsDir = resolve(import.meta.dirname, 'src/partials');

// Plugin: rewrites clean URLs (/about → /about.html) in dev server
function cleanUrlsPlugin() {
  return {
    name: 'clean-urls',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        // If the URL has no extension and isn't the root, rewrite to .html
        if (url && url !== '/' && !url.includes('.') && !url.startsWith('/@') && !url.startsWith('/src') && !url.startsWith('/node_modules')) {
          req.url = url + '.html' + (req.url?.includes('?') ? '?' + req.url.split('?')[1] : '');
        }
        next();
      });
    },
  };
}

// Plugin: replaces <!-- @include name --> with src/partials/name.html,
// so the header and footer live in one place
function partialsPlugin() {
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/<!-- @include ([\w-]+) -->/g, (_, name) =>
          readFileSync(resolve(partialsDir, `${name}.html`), 'utf-8').trim()
        ),
    },
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (resolve(file).startsWith(partialsDir)) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [partialsPlugin(), tailwindcss(), cleanUrlsPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        projects: resolve(import.meta.dirname, 'projects.html'),
        about: resolve(import.meta.dirname, 'about.html'),
        resume: resolve(import.meta.dirname, 'resume.html'),
        certification: resolve(import.meta.dirname, 'certification.html'),
        more: resolve(import.meta.dirname, 'more.html'),
      },
    },
  },
});
