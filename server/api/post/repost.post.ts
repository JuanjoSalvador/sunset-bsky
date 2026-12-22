import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { uri, cid, repostUri } = await readBody<{
    uri?: string
    cid?: string
    repostUri?: string | null
  }>(event)

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)
  const session = await client.restore(did)
  const agent = new Agent(session)

  if (repostUri) {
    await agent.deleteRepost(repostUri)
    return { reposted: false, uri: null }
  }

  if (!uri || !cid) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan uri o cid' })
  }

  const res = await agent.repost(uri, cid)
  return { reposted: true, uri: res.uri }
})