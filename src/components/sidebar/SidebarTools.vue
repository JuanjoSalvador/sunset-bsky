<script setup lang="ts">
const { user } = useBlueskyAuth()
const route = useRoute()
const toast = useToast()

const currentPage = ref('')
const newPost = ref('')
const isPosting = ref(false)

// El perfil ya viene de /api/me (cargado en layouts/default.vue)
const profile = computed(() => user.value?.profile ?? null)

watch(() => route.name, () => {
  const titles: Record<string, string> = {
    notifications: 'Notificaciones',
    'profile-handle': 'Perfil',
    index: 'Inicio',
  }
  currentPage.value = titles[route.name as string] || 'Sunset'
}, { immediate: true })

async function post() {
  const text = newPost.value.trim()
  if (!text || text.length > 300 || isPosting.value) return

  isPosting.value = true
  try {
    await $fetch('/api/post', {
      method: 'POST',
      body: { text },
    })
    toast.success({ title: 'Post sent!', message: 'Your post was sent successfully.' })
    newPost.value = ''
  }
  catch (error: any) {
    toast.error({
      title: 'Something went wrong :(',
      message: error?.data?.statusMessage || 'Your post cannot be sent right now.',
    })
  }
  finally {
    isPosting.value = false
  }
}
</script>

<template>
  <div class="sidebar">
    <div class="page-title">
      <h1 class="title is-3">
        {{ currentPage }}
      </h1>
    </div>

    <NuxtLink
      v-if="profile"
      :to="{
        name: 'profile-handle',
        params: { handle: profile.handle },
      }"
      id="user-profile"
      class="media"
    >
      <div class="media-left">
        <figure class="image is-48x48">
          <img :src="profile.avatar" class="is-rounded" :alt="profile.displayName || profile.handle">
        </figure>
      </div>
      <div class="media-content">
        <p class="title is-4">
          <span>{{ profile.displayName || profile.handle }}</span>
        </p>
        <p class="subtitle is-6">
          <span>@{{ profile.handle }}</span>
        </p>
      </div>
    </NuxtLink>

    <textarea
      v-model="newPost"
      class="textarea"
      rows="10"
      cols="28"
      placeholder="What's up?"
      :disabled="isPosting"
      @keydown.ctrl.enter.prevent="post()"
    />
    <br>
    <div class="field is-grouped is-grouped-right">
      <span class="post-length-counter" :class="{ 'has-text-danger': newPost.length > 300 }">
        {{ 300 - newPost.length }}
      </span>
      <p class="control">
        <button
          class="button"
          :class="{ 'is-loading': isPosting }"
          :disabled="isPosting || !newPost.trim() || newPost.length > 300"
          @click="post"
        >
          Post
        </button>
      </p>
    </div>
  </div>
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: 1rem;
}

#user-profile {
  margin-bottom: 1rem;
}

.post-length-counter {
  position: relative;
  top: 0.5rem;
}

.page-title {
  margin-bottom: 1rem;
}
</style>