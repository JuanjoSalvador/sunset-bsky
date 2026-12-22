import { getBlueskyOAuthClient } from '../../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const { handle } = await readBody<{ handle?: string }>(event)
  if (!handle?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Handle requerido' })
  }

  try {
    const { public: pub } = useRuntimeConfig(event)
    const client = await getBlueskyOAuthClient(pub.appUrl)
    const authUrl = await client.authorize(handle.trim(), {
      scope: 'atproto transition:generic',
    })

    return { url: authUrl.toString() }
  } catch (err: any) {
    console.error('[Bluesky OAuth login error]', err)
    throw createError({
      statusCode: 500,
      statusMessage: err?.message || 'Error interno en OAuth de Bluesky',
    })
  }
})