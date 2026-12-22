import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const query = getQuery(event)
  const cursor = typeof query.cursor === 'string' && query.cursor.length > 0
    ? query.cursor
    : undefined
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100)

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
  const { data } = await agent.listNotifications({ cursor, limit })

  // 1. Recoger URIs únicas de likes y reposts (solo posts)
  const subjectUris = Array.from(
    new Set(
      data.notifications
        .filter(n => (n.reason === 'like' || n.reason === 'repost') && typeof n.reasonSubject === 'string')
        .map(n => n.reasonSubject as string),
    ),
  )

  // 2. Consultar agent.getPosts en bloques de 25 (límite de AT Protocol)
  const postsByUri = new Map<string, any>()
  const chunkSize = 25

  for (let i = 0; i < subjectUris.length; i += chunkSize) {
    const chunk = subjectUris.slice(i, i + chunkSize)
    try {
      const postsRes = await agent.getPosts({ uris: chunk })
      for (const post of postsRes.data.posts) {
        postsByUri.set(post.uri, post)
      }
    }
    catch (err) {
      console.warn('[notifications] Error al resolver lote de posts:', err)
    }
  }

  // 3. Adjuntar subjectPost directamente en cada notificación
  const enrichedNotifications = data.notifications.map(n => ({
    ...n,
    subjectPost: n.reasonSubject ? (postsByUri.get(n.reasonSubject) ?? null) : null,
  }))

  return {
    notifications: enrichedNotifications,
    cursor: data.cursor ?? null,
  }
})