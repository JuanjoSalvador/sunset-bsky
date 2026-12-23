import { Agent } from '@atproto/api'
import { getBlueskyOAuthClient } from '../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const { text } = await readBody<{ text?: string }>(event)
  const content = text?.trim()

  if (!content) {
    throw createError({ statusCode: 400, statusMessage: 'El post no puede estar vacío' })
  }
  if (content.length > 300) {
    throw createError({ statusCode: 400, statusMessage: 'El post supera los 300 caracteres' })
  }

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)
  if (!client) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }
  const session = await client.restore(did)
  const agent = new Agent(session)

  const result = await agent.post({
    text: content,
    createdAt: new Date().toISOString(),
  })

  return result
})