export default defineEventHandler((event) => {
  const { public: pub } = useRuntimeConfig(event)
  const origin = pub.appUrl.replace(/\/$/, '')

  return {
    client_id: `${origin}/client-metadata.json`,
    client_name: 'Mi Cliente Bluesky',
    client_uri: origin,
    redirect_uris: [`${origin}/api/auth/bluesky/callback`],
    scope: 'atproto transition:generic',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    application_type: 'web',
    token_endpoint_auth_method: 'none',
    dpop_bound_access_tokens: true,
  }
})