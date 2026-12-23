<script setup lang="ts">
import { useSessionStore } from '@/stores/session'

const currentPage = ref('')
const sessionStore = useSessionStore()
const replyModal = useReplyModal()
const { user, loading, fetchSession, logout } = useBlueskyAuth()
const route = useRoute()

watch(() => route.name, () => {
  const titles: Record<string, string> = {
    notifications: 'Notificaciones',
    'profile-handle': 'Perfil',
    index: 'Inicio',
  }
  currentPage.value = titles[route.name as string] || 'Sunset'
}, { immediate: true })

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
  <div class="timeline-toolbar is-flex px-3 py-2">
    <div class="page-title has-text-centered">
      <h1 class="title is-3">
        {{ currentPage }}
      </h1>
    </div>
  </div>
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

  <PostReplyModal :is-open="replyModal.isOpen.value" :parent-post="replyModal.parentPost.value"
    @close="replyModal.close()" @replied="replyModal.notifyReplied($event)" />
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&family=Open+Sans:ital,wght@0,300;1,300&display=swap');

.timeline-toolbar {
  position: sticky;
  top: 0;
  z-index: 10;
  min-height: 1vh;
  height: 5vh;
  background-color: white;
}
</style>