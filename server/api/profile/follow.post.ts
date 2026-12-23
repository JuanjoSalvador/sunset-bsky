import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { subjectDid, followUri } = await readBody<{
    subjectDid?: string
    followUri?: string | null
  }>(event)

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)
  const session = await client.restore(did)
  const agent = new Agent(session)

  if (followUri) {
    await agent.deleteFollow(followUri)
    return { following: false, uri: null }
  }

  if (!subjectDid) {
    throw createError({ statusCode: 400, statusMessage: 'Falta subjectDid' })
  }

  const res = await agent.follow(subjectDid)
  return { following: true, uri: res.uri }
})