import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const query = getQuery(event)
  const cursor = typeof query.cursor === 'string' ? query.cursor : undefined
  const limit = Math.min(Number(query.limit) || 30, 100)

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)
  
  let session
  try {
      session = await client.restore(did)
   } catch {
      deleteCookie(event, 'bsky_did', { path: '/' })
      throw createError({ statusCode: 401, statusMessage: 'Sesión no válida o expirada' })
   }
  const agent = new Agent(session)

  const { data } = await agent.getTimeline({ cursor, limit })
  return {
    feed: data.feed,
    cursor: data.cursor,
  }
})