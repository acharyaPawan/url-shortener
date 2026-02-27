import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { healthRoutes } from './routes/health.js'
import { urlRoutes } from './routes/urls.js'

const app = new Hono()
app.route('/health', healthRoutes)
app.route('/urls', urlRoutes)

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
