import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { actor } = getQuery(event)
  if (typeof actor !== 'string' || !actor.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el parámetro actor' })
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
  const { data } = await agent.getProfile({ actor: actor.trim() })

  return { profile: data }
})