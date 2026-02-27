export type ApiError = {
  error: string
  message: string
}

export const jsonError = (error: string, message: string): ApiError => ({
  error,
  message,
})
