import { getBlueskyOAuthClient } from '../../..//utils/bluesky-oauth'

export default defineEventHandler(async (event) => {
  const did = getCookie(event, 'bsky_did')
  const { public: pub } = useRuntimeConfig(event)

  if (did) {
    try {
      const client = await getBlueskyOAuthClient(pub.appUrl)
      // Si el método revoke existe en tu versión de @atproto/oauth-client-node, revoca en servidor
      if (typeof (client as any).revoke === 'function') {
        await (client as any).revoke(did)
      }
    }
    catch (error) {
      // No bloqueamos el logout local si la sesión ya expiró o fue revocada en el PDS
      console.warn('[Bluesky OAuth logout] No se pudo revocar la sesión remota:', error)
    }

    // Limpia también la sesión persistida en useStorage('data') si usas el mismo prefijo
    const storage = useStorage('data')
    const sanitizedDid = did.replace(/[^a-zA-Z0-9_-]/g, '_')
    await storage.removeItem(`oauth_session_${sanitizedDid}`)
  }

  deleteCookie(event, 'bsky_did', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  })

  return { ok: true }
})