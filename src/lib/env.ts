import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url('NEXT_PUBLIC_API_URL must be a valid URL')
    .default('http://localhost:3000/api/v1'),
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
      NEXT_PUBLIC_API_URL: 'http://localhost:3000/api/v1',
      NEXT_PUBLIC_APP_ENV: 'development' as const,
    };
  }

  return result.data;
}

export const env = validateEnv();

