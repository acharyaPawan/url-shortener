import { randomBytes } from "node:crypto"



const ALIAS_LENGTH = 6
const ALIAS_CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export const generateAlias = (): string => {
  const bytes = randomBytes(ALIAS_LENGTH)
  let alias = ''

  for (const byte of bytes) {
    alias += ALIAS_CHARSET[byte % ALIAS_CHARSET.length]
  }

  return alias
}