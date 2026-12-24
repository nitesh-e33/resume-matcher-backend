import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

const databaseUrl = process.env.DATABASE_URL;
const sslEnv = process.env.DATABASE_SSL;
const useSsl =
  sslEnv === 'true' ||
  (sslEnv !== 'false' &&
    Boolean(
      databaseUrl &&
      databaseUrl.includes('sslmode=') &&
      !databaseUrl.includes('sslmode=disable'),
    ));
const ssl = useSsl ? { rejectUnauthorized: false } : false;

export default new DataSource(
  databaseUrl
    ? {
        type: 'postgres',
        url: databaseUrl,
        ssl,
        entities: ['src/**/*.entity.ts'],
        migrations: ['src/migrations/*.ts'],
      }
    : {
        type: 'postgres',
        host: process.env.DATABASE_HOST ?? 'localhost',
        port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
        username: process.env.DATABASE_USER,
        password: process.env.DATABASE_PASSWORD,
        database: process.env.DATABASE_NAME,
        ssl,
        entities: ['src/**/*.entity.ts'],
        migrations: ['src/migrations/*.ts'],
      },
);
