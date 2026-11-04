import { createServer, type Server } from 'node:http';
import { healthResponseSchema, readyResponseSchema } from '@elofy/shared';

export type ReadyCheck = () => Promise<Record<string, boolean>>;

export function startWorkerHealthServer(
  port: number,
  readyCheck: ReadyCheck = async () => ({}),
): Server {
  const server = createServer((req, res) => {
    const url = req.url ?? '/';
    res.setHeader('content-type', 'application/json; charset=utf-8');

    if (url === '/health') {
      const body = healthResponseSchema.parse({
        status: 'ok',
        service: 'elofy-worker',
        timestamp: new Date().toISOString(),
      });
      res.statusCode = 200;
      res.end(JSON.stringify(body));
      return;
    }

    if (url === '/ready') {
      readyCheck()
        .catch(() => ({ checks: false }))
        .then((checks) => {
          const all = { process: true, ...checks };
          const ok = Object.values(all).every(Boolean);
          const body = readyResponseSchema.parse({
            status: ok ? 'ready' : 'not_ready',
            service: 'elofy-worker',
            checks: all,
            timestamp: new Date().toISOString(),
          });
          res.statusCode = ok ? 200 : 503;
          res.end(JSON.stringify(body));
        });
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'not_found' }));
  });

  server.listen(port);
  return server;
}
