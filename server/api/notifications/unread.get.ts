import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)

  let session
  try {
    session = await client.restore(did)
  }
  catch {
    deleteCookie(event, 'bsky_did', { path: '/' })
    throw createError({ statusCode: 401, statusMessage: 'Sesión no válida o expirada' })
  }

  const agent = new Agent(session)
  const { data } = await agent.app.bsky.notification.getUnreadCount()

  return {
    count: data.count ?? 0,
  }
})