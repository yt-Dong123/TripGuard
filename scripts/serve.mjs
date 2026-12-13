import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import tripGuard from '../dist/server/index.js';

const host = '127.0.0.1';
const port = Number(process.env.TRIPGUARD_PORT || '8787');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('TRIPGUARD_PORT must be between 1 and 65535');
}

const server = createServer(async (incoming, outgoing) => {
  const controller = new AbortController();
  outgoing.once('close', () => {
    if (!outgoing.writableFinished) controller.abort();
  });

  try {
    const options = { method: incoming.method, headers: incoming.headers, signal: controller.signal };
    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
      options.body = Readable.toWeb(incoming);
      options.duplex = 'half';
    }
    const url = new URL(incoming.url, `http://${host}:${port}`);
    const response = await tripGuard.fetch(new Request(url, options), process.env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch {
    if (outgoing.destroyed) return;
    if (outgoing.headersSent) {
      outgoing.destroy();
      return;
    }
    outgoing.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    outgoing.end(JSON.stringify({ error: 'TripGuard 暂时无法处理请求' }));
  }
});

server.listen(port, host, () => console.log(`TripGuard listening at http://${host}:${port}`));
