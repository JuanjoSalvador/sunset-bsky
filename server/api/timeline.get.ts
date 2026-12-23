import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

const GET_POSTS_CHUNK_SIZE = 25

function isHydratedPostView(value: unknown): value is Record<string, any> {
  if (!value || typeof value !== 'object')
    return false

  const candidate = value as Record<string, any>
  return Boolean(candidate.uri && candidate.cid && candidate.author?.handle && candidate.record)
}

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const query = getQuery(event)
  const cursor = typeof query.cursor === 'string' && query.cursor.length > 0
    ? query.cursor
    : undefined
  const limit = Math.min(Math.max(Number(query.limit) || 30, 1), 100)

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
  const { data } = await agent.getTimeline({ cursor, limit })

  // 1. Recoger URIs únicas de reply.parent que no vengan ya hidratadas
  const missingParentUris = Array.from(
    new Set(
      data.feed
        .map((item: any) => item?.reply?.parent)
        .filter((parent: any) => typeof parent?.uri === 'string' && !isHydratedPostView(parent))
        .map((parent: any) => parent.uri as string),
    ),
  )

  // 2. Resolver en bloque (máximo 25 URIs por llamada)
  const parentsByUri = new Map<string, any>()
  for (let i = 0; i < missingParentUris.length; i += GET_POSTS_CHUNK_SIZE) {
    const chunk = missingParentUris.slice(i, i + GET_POSTS_CHUNK_SIZE)
    try {
      const postsRes = await agent.getPosts({ uris: chunk })
      for (const post of postsRes.data.posts) {
        parentsByUri.set(post.uri, post)
      }
    }
    catch (error) {
      console.warn('[timeline] No se pudo resolver un lote de reply.parent:', error)
    }
  }

  // 3. Reinyectar el padre completo manteniendo intactos blockedPost / notFoundPost
  const feed = data.feed.map((item: any) => {
    const parent = item?.reply?.parent
    if (!parent?.uri || isHydratedPostView(parent))
      return item

    const hydratedParent = parentsByUri.get(parent.uri)
    if (!hydratedParent)
      return item

    return {
      ...item,
      reply: {
        ...item.reply,
        parent: hydratedParent,
      },
    }
  })

  return {
    feed,
    cursor: data.cursor ?? null,
  }
})