import { Agent, RichText } from '@atproto/api'
import { getBlueskyOAuthClient } from '../../utils/bluesky-oauth'

interface ReplyBody {
  text: string
  parent: {
    uri: string
    cid: string
  }
  root: {
    uri: string
    cid: string
  }
}

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  if (!did) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const body = await readBody<ReplyBody>(event)
  const text = body?.text?.trim()

  if (!text) {
    throw createError({ statusCode: 400, statusMessage: 'El texto de la respuesta está vacío' })
  }

  if (text.length > 300) {
    throw createError({ statusCode: 400, statusMessage: 'La respuesta supera el límite de 300 caracteres' })
  }

  if (!body?.parent?.uri || !body?.parent?.cid || !body?.root?.uri || !body?.root?.cid) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan referencias parent o root del hilo' })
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

  const rt = new RichText({ text })
  await rt.detectFacets(agent)

  const res = await agent.post({
    text: rt.text,
    facets: rt.facets,
    reply: {
      root: {
        uri: body.root.uri,
        cid: body.root.cid,
      },
      parent: {
        uri: body.parent.uri,
        cid: body.parent.cid,
      },
    },
    createdAt: new Date().toISOString(),
  })

  return {
    uri: res.uri,
    cid: res.cid,
  }
})