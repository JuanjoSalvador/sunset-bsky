import { getBlueskyOAuthClient } from '../../../utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (typeof v === 'string') params.set(k, v)
  }

  const { public: pub } = useRuntimeConfig(event)
  const client = await getBlueskyOAuthClient(pub.appUrl)
  const { session } = await client.callback(params)

  // Guarda el DID en una cookie HttpOnly, SameSite=Lax y Secure en producción
  setCookie(event, 'bsky_did', session.did, {
    httpOnly: true,
    sameSite: 'lax',
    secure: pub.appUrl.startsWith('https://'),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })

  return sendRedirect(event, '/')
})