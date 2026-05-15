const jwtSecret = process.env.JWT_SECRET
const encryptionSalt = process.env.ENCRYPTION_SALT

if (!jwtSecret || !encryptionSalt) {
  throw new Error(
    'Missing required env vars: JWT_SECRET and ENCRYPTION_SALT must be set in .env (see .env.example)'
  )
}

export const config = {
  jwtSecret,
  port: parseInt(process.env.PORT ?? '3001', 10),
  claudeApiKey: process.env.CLAUDE_API_KEY ?? '',
  encryptionSalt,
} as const
