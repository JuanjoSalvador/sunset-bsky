<script setup lang="ts">
const { login, loading, error } = useBlueskyAuth()
const handle = ref('')

async function onSubmit() {
  if (!handle.value.trim()) return
  await login(handle.value)
}
</script>

<template>
  <main style="max-width: 420px; margin: 4rem auto; padding: 1.5rem;">
    <h1>Entrar con Bluesky</h1>
    <p>Introduce tu handle completo (por ejemplo, <code>usuario.bsky.social</code>).</p>

    <form @submit.prevent="onSubmit" style="display: grid; gap: 0.75rem;">
      <label for="handle">Handle de Bluesky</label>
      <input
        id="handle"
        v-model="handle"
        type="text"
        placeholder="tu-usuario.bsky.social"
        autocomplete="username"
        autocapitalize="none"
        required
        :disabled="loading"
      />

      <p v-if="error" style="color: #dc2626; margin: 0;">{{ error }}</p>

      <button type="submit" :disabled="loading || !handle.trim()">
        {{ loading ? 'Redirigiendo...' : 'Continuar con Bluesky' }}
      </button>
    </form>
  </main>
</template>