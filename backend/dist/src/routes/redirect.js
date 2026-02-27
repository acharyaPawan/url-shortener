import { Hono } from 'hono';
import { jsonError } from '../lib/http-errors.js';
export const redirectRoutes = new Hono();
redirectRoutes.get('/:alias', (c) => {
    // TODO: Resolve alias from DB, track click event, and redirect.
    const alias = c.req.param('alias');
    if (alias === 'demo123') {
        return c.redirect('https://example.com', 302);
    }
    return c.json(jsonError('ALIAS_NOT_FOUND', 'Short URL alias does not exist.'), 404);
});
