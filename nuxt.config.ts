// https://nuxt.com/docs/api/configuration/nuxt-config
const env = (globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> }
}).process?.env ?? {}

export default defineNuxtConfig({
  devtools: { enabled: true },
  app: {
    keepalive: true,
    head: {
      title: 'Sunset',
      htmlAttrs: {
        lang: 'en',
      },
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      ],
    },
  },
  css: ['bulma/css/bulma.min.css'],
  modules: [
    '@pinia/nuxt',
    '@vesp/nuxt-fontawesome',
    'nuxt-twemoji',
    '@nuxtjs/google-fonts',
    'nuxt-toast'
  ],
  plugins: [
    {
      src: '~/plugins/bsky-agent.ts',
    },
  ],
  fontawesome: {
    icons: {
      solid: ['repeat', 'heart', 'bell', 'right-from-bracket', 'house', 'reply', 'book-open', 'share-nodes', 'user-plus', 'arrow-left', 'circle-user'],
      regular: ['comment', 'heart'],
      brands: ['github', 'bluesky']
    }
  },
  srcDir: 'src',
  runtimeConfig: {
    sessionSecret: env.NUXT_SESSION_SECRET || '',
    blueskyPrivateKeyJwk: env.BLUESKY_PRIVATE_KEY_JWK || '', // opcional si usas private_key_jwt
    public: {
      appUrl: env.NUXT_PUBLIC_APP_URL || 'http://127.0.0.1:3000',
    },
  },
  nitro: {
    storage: {
      data: {
        driver: 'fs',
        base: './.data/bluesky-oauth',
      },
    },
  },
})