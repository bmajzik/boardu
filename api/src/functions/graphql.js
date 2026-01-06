import { createGraphQLHandler } from '@redwoodjs/graphql-server'

import directives from 'src/directives/**/*.{js,ts}'
import sdls from 'src/graphql/**/*.sdl.{js,ts}'
import services from 'src/services/**/*.{js,ts}'

import { db } from 'src/lib/db'
import { logger } from 'src/lib/logger'
import { realtime } from 'src/lib/realtime'

/**
 * Get allowed CORS origins based on environment
 */
const getAllowedOrigins = () => {
  const origins = [
    'capacitor://localhost', // Always allow Capacitor
  ]

  // Add configured web URL if available
  if (process.env.WEB_URL) {
    origins.push(process.env.WEB_URL)
  }

  // Development-only origins
  if (process.env.NODE_ENV === 'development') {
    origins.push('http://localhost')
    origins.push('http://localhost:8910')

    // Allow custom local network IP if specified
    if (process.env.LOCAL_NETWORK_IP) {
      origins.push(`http://${process.env.LOCAL_NETWORK_IP}:8910`)
    }
  }

  return origins
}

export const handler = createGraphQLHandler({
  loggerConfig: { logger, options: {} },
  directives,
  sdls,
  services,
  realtime,
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  onException: () => {
    // Disconnect from your database with an unhandled exception.
    db.$disconnect()
  },
})
