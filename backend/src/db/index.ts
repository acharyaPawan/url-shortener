import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

export const db = drizzle(
    process.env.DATABASE_URL ??
        'postgresql://postgres:postgres@localhost:5432/url_shortener'
);
