import { NodeOAuthClient, type NodeSavedSession, type NodeSavedState } from '@atproto/oauth-client-node'
import { Redis } from '@upstash/redis'

let clientPromise: Promise<NodeOAuthClient> | null = null

function sanitizeKey(key: string) {
  return key.replace(/[^a-zA-Z0-9_-]/g, '_')
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN

  if (!url || !token)
    return null

  return new Redis({ url, token })
}

export function getBlueskyOAuthClient(origin: string) {
  if (clientPromise)
    return clientPromise

  const redis = getRedisClient()
  const storage = useStorage('data')
  const baseUrl = origin.replace(/\/$/, '')
  const isLocalDev = baseUrl.startsWith('http://127.0.0.1') || baseUrl.startsWith('http://localhost')

  const stores = redis
    ? {
        stateStore: {
          async get(key: string) {
            return (await redis.get<NodeSavedState>(`oauth_state_${sanitizeKey(key)}`)) ?? undefined
          },
          async set(key: string, val: NodeSavedState) {
            await redis.set(`oauth_state_${sanitizeKey(key)}`, val, { ex: 600 })
          },
          async del(key: string) {
            await redis.del(`oauth_state_${sanitizeKey(key)}`)
          },
        },
        sessionStore: {
          async get(sub: string) {
            return (await redis.get<NodeSavedSession>(`oauth_session_${sanitizeKey(sub)}`)) ?? undefined
          },
          async set(sub: string, val: NodeSavedSession) {
            await redis.set(`oauth_session_${sanitizeKey(sub)}`, val, { ex: 60 * 60 * 24 * 30 })
          },
          async del(sub: string) {
            await redis.del(`oauth_session_${sanitizeKey(sub)}`)
          },
        },
      }
    : {
        stateStore: {
          async get(key: string) {
            return (await storage.getItem<NodeSavedState>(`oauth_state_${sanitizeKey(key)}`)) ?? undefined
          },
          async set(key: string, val: NodeSavedState) {
            await storage.setItem(`oauth_state_${sanitizeKey(key)}`, val)
          },
          async del(key: string) {
            await storage.removeItem(`oauth_state_${sanitizeKey(key)}`)
          },
        },
        sessionStore: {
          async get(sub: string) {
            return (await storage.getItem<NodeSavedSession>(`oauth_session_${sanitizeKey(sub)}`)) ?? undefined
          },
          async set(sub: string, val: NodeSavedSession) {
            await storage.setItem(`oauth_session_${sanitizeKey(sub)}`, val)
          },
          async del(sub: string) {
            await storage.removeItem(`oauth_session_${sanitizeKey(sub)}`)
          },
        },
      }

  if (isLocalDev) {
    const redirectUri = 'http://127.0.0.1:3000/api/auth/bluesky/callback'
    const scope = 'atproto transition:generic'
    const loopbackClientId = `http://localhost?redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}`

    clientPromise = Promise.resolve(
      new NodeOAuthClient({
        clientMetadata: {
          client_id: loopbackClientId,
          client_name: 'Sunset (Dev)',
          client_uri: 'http://127.0.0.1:3000',
          redirect_uris: [redirectUri],
          scope,
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          application_type: 'web',
          token_endpoint_auth_method: 'none',
          dpop_bound_access_tokens: true,
        },
        ...stores,
      }),
    )
  }
  else {
    clientPromise = fetch(`${baseUrl}/client-metadata.json`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load OAuth client metadata: ${response.status}`)
        }
        return response.json()
      })
      .then((clientMetadata) => new NodeOAuthClient({ clientMetadata, ...stores }))
  }

  return clientPromise
}