/** Serves dist/ for the browser tests, with the headers from public/_headers. Not for production. */
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve('dist');
const port = Number(process.argv[2] ?? 4321);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
const headers = Object.fromEntries((await readFile('public/_headers', 'utf8')).split('\n\n')[0].split('\n').slice(1)
  .map((line) => line.trim().split(': ')).map(([key, ...value]) => [key, value.join(': ').replace('; upgrade-insecure-requests', '')]).filter(([key]) => key !== 'Strict-Transport-Security'));

createServer(async (req, res) => {
  const send = (status, path) => {
    res.writeHead(status, { ...headers, 'Content-Type': types[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(res);
  };
  try {
    let path = join(root, normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)));
    if (path !== root && !path.startsWith(root + sep)) throw new Error('outside dist');
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    await stat(path);
    send(200, path);
  } catch { send(404, join(root, '404.html')); }
}).listen(port, () => console.log(`http://localhost:${port}`));
