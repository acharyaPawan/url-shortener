const PG_UNIQUE_VIOLATION = '23505'
export const isUniqueViolation = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false
  return Reflect.get(error, 'code') === PG_UNIQUE_VIOLATION
}