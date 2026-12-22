<script setup lang="ts">
import { useSessionStore } from '@/stores/session'

const sessionStore = useSessionStore()
const { user, loading, fetchSession, logout } = useBlueskyAuth()

// Comprueba la sesión OAuth en SSR y en cliente
await useAsyncData('bsky-session', async () => {
  await fetchSession()
  if (user.value) {
    sessionStore.setSession(user.value)
  } else {
    sessionStore.clearSession()
  }
  return user.value
})

async function onLogoutSuccess() {
  sessionStore.clearSession()
  await logout()
}
</script>

<template>
  <section v-if="user" class="section">
    <div class="columns is-4">
      <div class="column is-one-quarter">
        <SidebarTools />
      </div>
      <div class="column is-two-quarters">
        <slot />
      </div>
      <div class="column is-one-quarter">
        <SidebarMenu @logout-success="onLogoutSuccess" />
      </div>
    </div>
  </section>

  <Login v-else-if="!loading" />
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&family=Open+Sans:ital,wght@0,300;1,300&display=swap');
</style>