import { API_BASE_URL } from '../config/env.ts'
import { to } from '../../utils/to.ts'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RequestJsonOptions = {
  method?: HttpMethod
  headers?: HeadersInit
  body?: BodyInit | null
  timeoutMs?: number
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

export class RequestTimeoutError extends Error {
  timeoutMs: number

  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`)
    this.timeoutMs = timeoutMs
  }
}

const DEFAULT_TIMEOUT_MS = 10_000

const parseJsonSafely = async (response: Response): Promise<unknown> => {
  const [parseError, parsed] = await to(response.json())
  if (parseError) return null
  return parsed
}

export const requestJson = async <T>(
  path: string,
  options: RequestJsonOptions = {},
): Promise<T> => {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const abortController = new AbortController()
  let timeoutId: number | null = null

  const fetchPromise = fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    body: options.body ?? null,
    signal: abortController.signal,
  })

  const timeoutPromise = new Promise<Response>((_, reject) => {
    timeoutId = window.setTimeout(() => {
      abortController.abort()
      reject(new RequestTimeoutError(timeoutMs))
    }, timeoutMs)
  })

  const [fetchError, response] = await to(Promise.race([fetchPromise, timeoutPromise]))
  if (timeoutId !== null) {
    window.clearTimeout(timeoutId)
  }

  if (fetchError || !response) {
    if (fetchError instanceof RequestTimeoutError) {
      throw fetchError
    }

    if (fetchError instanceof DOMException && fetchError.name === 'AbortError') {
      throw new RequestTimeoutError(timeoutMs)
    }

    throw fetchError
  }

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
