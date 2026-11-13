import { createServer, type Server } from 'node:http';
import {
  healthResponseSchema,
  readyResponseSchema,
  type WorkerMetricsResponse,
} from '@elofy/shared';

export type ReadyCheck = () => Promise<Record<string, boolean>>;
export type MetricsProvider = () => Promise<WorkerMetricsResponse>;

export function startWorkerHealthServer(
  port: number,
  readyCheck: ReadyCheck = async () => ({}),
  metricsProvider?: MetricsProvider,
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

    // Somente leitura: o provedor já devolve o corpo validado por Zod, sem PUUID nem chave.
    if (url === '/metrics' && req.method === 'GET' && metricsProvider) {
      metricsProvider()
        .then((body) => {
          res.statusCode = 200;
          res.end(JSON.stringify(body));
        })
        .catch(() => {
          res.statusCode = 503;
          res.end(JSON.stringify({ error: 'metrics_unavailable' }));
        });
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'not_found' }));
  });

  server.listen(port);
  return server;
}
