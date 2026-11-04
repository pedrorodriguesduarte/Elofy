import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { type FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

export async function registerSwagger(app: FastifyInstance) {
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Elofy API',
        description:
          'Estatísticas agregadas de League of Legends (dados oficiais da Riot). Elofy is not endorsed by Riot Games.',
        version: '1.0.0',
      },
      tags: [
        { name: 'meta', description: 'Filtros e partições disponíveis' },
        { name: 'stats', description: 'Tier list e campeões' },
        { name: 'summoner', description: 'Busca de invocador' },
        { name: 'esports', description: 'Calendário de campeonatos' },
        { name: 'ops', description: 'Saúde do serviço' },
      ],
    },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: '/docs', staticCSP: true });
}
