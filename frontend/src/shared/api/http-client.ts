import { API_BASE_URL } from '../config/env.ts'
import { to } from '../../utils/to.ts'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RequestJsonOptions = {
  method?: HttpMethod
  headers?: HeadersInit
  body?: BodyInit | null
}

export class HttpError extends Error {
  status: number
  data: unknown
  headers: Headers

  constructor(params: { status: number; data: unknown; headers: Headers; message: string }) {
    super(params.message)
    this.status = params.status
    this.data = params.data
    this.headers = params.headers
  }
}

const parseJsonSafely = async (response: Response): Promise<unknown> => {
  const [parseError, parsed] = await to(response.json())
  if (parseError) return null
  return parsed
}

export const requestJson = async <T>(
  path: string,
  options: RequestJsonOptions = {},
): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    body: options.body ?? null,
  })

  const payload = await parseJsonSafely(response)

  if (!response.ok) {
    throw new HttpError({
      status: response.status,
      data: payload,
      headers: response.headers,
      message: `Request failed with status ${response.status}`,
    })
  }

  return payload as T
}
