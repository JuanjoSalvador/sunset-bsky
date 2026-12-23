<script setup lang="ts">
const emit = defineEmits<{
  loginStart: [handle: string]
  loginError: [message: string]
}>()

const identifier = ref('')
const isSubmitting = ref(false)
const loginError = ref(false)
const errorMessage = ref('')

function normalizeHandle(raw: string) {
  return raw.trim().replace(/^@/, '')
}

async function login() {
  const handle = normalizeHandle(identifier.value)
  loginError.value = false
  errorMessage.value = ''

  if (!handle) {
    loginError.value = true
    errorMessage.value = 'Introduce tu handle o DID de Bluesky.'
    emit('loginError', errorMessage.value)
    return
  }

  isSubmitting.value = true
  emit('loginStart', handle)

  try {
    const { url } = await $fetch<{ url: string }>('/api/auth/bluesky/login', {
      method: 'POST',
      body: { handle },
    })

    window.location.assign(url)
  }
  catch (error: any) {
    const message =
      error?.data?.statusMessage ||
      error?.data?.message ||
      error?.message ||
      'No se pudo iniciar OAuth con Bluesky.'

    loginError.value = true
    errorMessage.value = message
    isSubmitting.value = false
    emit('loginError', message)
  }
}
</script>

<template>
  <section class="section is-vcentered">
    <div class="columns is-flex is-centered">
      <div class="column is-one-third has-text-centered">
        <figure>
          <img src="/sunset-logo.png" alt="Sunset Logo" width="200" height="200">
        </figure>
        <br>
        <h1 class="title is-1">
          Sunset
        </h1>
        <h2 class="subtitle">
          Yet Another Bluesky Client.
        </h2>

        <form @submit.prevent="login">
          <div class="field">
            <div class="control">
              <input
                v-model="identifier"
                type="text"
                placeholder="Handle (ej. usuario.bsky.social)"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                class="input"
                :class="loginError ? 'is-danger' : ''"
                :disabled="isSubmitting"
              >
            </div>
            <p v-if="loginError" class="help is-danger">
              {{ errorMessage }}
            </p>
          </div>

          <div class="field is-grouped is-grouped-centered">
            <p class="control">
              <button
                type="submit"
                class="button is-primary"
                :class="{ 'is-loading': isSubmitting }"
                :disabled="isSubmitting"
              >
                <strong>Continue with Bluesky</strong>
              </button>
            </p>
          </div>
        </form>

        <br>
        <Announcement />
      </div>
    </div>
  </section>
  <section class="section has-text-centered is-size-7">
    <span>
      Created and maintained by <a href="https://bsky.app" target="_blank" rel="noopener noreferrer">Juanjo Salvador</a>. Not affiliated with Bluesky Social.
    </span>
    <p>
      Don't have an account? Sign up at
      <a href="https://bsky.app" target="_blank" rel="noopener noreferrer">bsky.app</a>
    </p>
  </section>
</template>

<style scoped>
.columns.is-vcentered {
  align-items: center;
  -webkit-box-align: center;
  -ms-flex-align: center;
}
</style>