export type GoResult<T, E = Error> = [value: T, error: null] | [value: null, error: E]

export const ok = <T>(value: T): GoResult<T, never> => [value, null]

export const err = <E>(error: E): GoResult<never, E> => [null, error]

export const isErr = <T, E>(result: GoResult<T, E>): result is [null, E] =>
  result[1] !== null

export const isOk = <T, E>(result: GoResult<T, E>): result is [T, null] =>
  result[1] === null

export const trySync = <T, E = Error>(
  fn: () => T,
  mapError?: (error: unknown) => E,
): GoResult<T, E> => {
  try {
    return ok(fn())
  } catch (error) {
    return err(mapError ? mapError(error) : (error as E))
  }
}

export const tryAsync = async <T, E = Error>(
  fn: () => Promise<T>,
  mapError?: (error: unknown) => E,
): Promise<GoResult<T, E>> => {
  try {
    return ok(await fn())
  } catch (error) {
    return err(mapError ? mapError(error) : (error as E))
  }
}
