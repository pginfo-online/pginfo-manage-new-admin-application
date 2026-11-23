import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .refine((value) => value === '/api/v1' || /^https?:\/\//.test(value) && URL.canParse(value), 'Expected an HTTP API URL or /api/v1')
    .default('/api/v1'),
  NEXT_PUBLIC_APP_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
});

function validateEnv() {
  const result = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  });

  if (!result.success) {
    console.error('Invalid environment variables:', result.error.format());
    return {
      NEXT_PUBLIC_API_URL: '/api/v1',
      NEXT_PUBLIC_APP_ENV: 'development' as const,
    };
  }

  return result.data;
}

export const env = validateEnv();

