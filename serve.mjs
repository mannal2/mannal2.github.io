// Static server for previewing dist/.
// Usage: node serve.mjs [port] [--watch]
//   --watch: build first, rebuild when src/ or build.mjs changes, and reload open pages.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, extname, normalize } from 'node:path';

const ROOT = 'dist';
const args = process.argv.slice(2);
const WATCH = args.includes('--watch');
const PORT = Number(args.find((a) => /^\d+$/.test(a))) || 4173;
const TYPES = {
  '.mp4': 'video/mp4',
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};

// Dev-only snippet: injected into served HTML, never written to dist/.
const RELOAD_SNIPPET = '<script>new EventSource("/__reload").onmessage = () => location.reload();</script>';
const clients = new Set();

function build() {
  const r = spawnSync(process.execPath, ['build.mjs'], { stdio: 'inherit' });
  return r.status === 0;
}

async function resolve(urlPath) {
  const base = join(ROOT, normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, ''));
  for (const p of [base, base + '.html', join(base, 'index.html')]) {
    try { if ((await stat(p)).isFile()) return p; } catch {}
  }
  return null;
}

if (WATCH) {
  build();
  let timer = 0;
  const onChange = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`\n[watch] ${new Date().toLocaleTimeString()} rebuilding…`);
      if (build()) clients.forEach((res) => res.write('data: reload\n\n'));
      else console.log('[watch] build failed; open pages were not reloaded.');
    }, 80);
  };
  watch('src', { recursive: true }, onChange);
  // Watch the folder, not the file: editors that save by replacing the file would end a file watch.
  watch('.', (event, name) => { if (name === 'build.mjs') onChange(); });
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');

  if (WATCH && pathname === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  const file = await resolve(pathname);
  if (!file) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('404'); }
  const type = TYPES[extname(file)] || 'application/octet-stream';
  let body = await readFile(file);
  if (WATCH && extname(file) === '.html') body = body.toString().replace('</body>', RELOAD_SNIPPET + '</body>');
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
  res.end(body);
}).listen(PORT, () => console.log(`http://localhost:${PORT}${WATCH ? '  (watching src/ and build.mjs)' : ''}`));
