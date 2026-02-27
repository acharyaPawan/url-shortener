/**
 * await-to-js style helper
 * Usage:
 * const [err, data] = await to(somePromise, { code: 'X' })
 */
export type ToResult<T, E = Error> = [E, undefined] | [null, T]

export function to<T, E = Error>(
  promise: Promise<T>,
  errorExt?: Record<string, unknown>,
): Promise<ToResult<T, E>> {
  return promise
    .then((data): ToResult<T, E> => [null, data])
    .catch((err: unknown): ToResult<T, E> => {
      if (errorExt && err && typeof err === 'object') {
        Object.assign(err, errorExt)
      }
      return [err as E, undefined]
    })
}

export default to
