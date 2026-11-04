import { z } from 'zod';

export const confidenceSealSchema = z.enum(['baixa', 'media', 'alta']);
