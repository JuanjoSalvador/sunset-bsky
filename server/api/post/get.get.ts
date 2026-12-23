import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { uri } = getQuery(event)
  if (typeof uri !== 'string' || !uri.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el parámetro uri' })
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
  const { data } = await agent.getPosts({ uris: [uri.trim()] })

  return {
    post: data.posts[0] ?? null,
  }
})