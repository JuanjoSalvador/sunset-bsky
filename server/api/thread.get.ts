import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const query = getQuery(event)
  const handle = typeof query.handle === 'string' ? query.handle.trim() : ''
  const rkey = typeof query.rkey === 'string' ? query.rkey.trim() : ''

  if (!handle || !rkey) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan handle o rkey' })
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

  const targetDid = handle.startsWith('did:')
    ? handle
    : (await agent.getProfile({ actor: handle })).data.did

  const uri = `at://${targetDid}/app.bsky.feed.post/${rkey}`
  const { data } = await agent.getPostThread({ uri, depth: 6 })

  const thread: any = data.thread

  return {
    uri,
    parent: thread?.parent ?? null,
    post: thread?.post ?? null,
    replies: Array.isArray(thread?.replies) ? thread.replies : [],
  }
})