import { Hono } from 'hono'
import { getHealthHandler } from './handlers.js'

export const healthRoutes = new Hono()

healthRoutes.get('/', getHealthHandler)
