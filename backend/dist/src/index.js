import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { healthRoutes } from './routes/health.js';
import { redirectRoutes } from './routes/redirect.js';
import { urlRoutes } from './routes/urls.js';
const app = new Hono();
const apiV1 = new Hono();
apiV1.route('/', healthRoutes);
apiV1.route('/', urlRoutes);
app.route('/api/v1', apiV1);
app.route('/', redirectRoutes);
serve({
    fetch: app.fetch,
    port: 3000
}, (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
});
