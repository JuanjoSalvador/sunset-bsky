export interface BlueskyProfile {
  did: string
  handle: string
  displayName?: string
  avatar?: string
}

export interface BlueskyAuthUser {
  did: string
  profile: BlueskyProfile | null
}

interface MeResponse {
  did: string
  profile?: BlueskyProfile | null
}

export function useBlueskyAuth() {
  const user = useState<BlueskyAuthUser | null>('bsky-auth-user', () => null)
  const loading = useState<boolean>('bsky-auth-loading', () => false)
  const error = useState<string | null>('bsky-auth-error', () => null)

  async function fetchSession(force = false): Promise<BlueskyAuthUser | null> {
    if (loading.value && !force) {
      return user.value
    }

    loading.value = true
    error.value = null

    try {
      const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined
      const data = await $fetch<MeResponse>('/api/me', {
        headers,
        // Evita que $fetch lance en 401 si quieres tratarlo como sesión cerrada
        ignoreResponseError: true,
      })

      if (!data || !data.did) {
        user.value = null
        return null
      }

      const authUser: BlueskyAuthUser = {
        did: data.did,
        profile: data.profile ?? null,
      }
      user.value = authUser
      return authUser
    }
    catch (err: any) {
      error.value = err?.data?.statusMessage || err?.message || 'Error al comprobar la sesión'
      user.value = null
      return null
    }
    finally {
      loading.value = false
    }
  }

  async function login(handle: string): Promise<void> {
    const cleanHandle = handle.trim()
    if (!cleanHandle) {
      throw new Error('Introduce tu handle de Bluesky (p. ej. usuario.bsky.social).')
    }

    loading.value = true
    error.value = null

    try {
      const res = await $fetch<{ url: string }>('/api/auth/bluesky/login', {
        method: 'POST',
        body: { handle: cleanHandle },
      })

      if (!res?.url) {
        throw new Error('No se recibió la URL de autorización de Bluesky.')
      }

      if (import.meta.client) {
        window.location.assign(res.url)
      }
    }
    catch (err: any) {
      error.value = err?.data?.statusMessage || err?.message || 'No se pudo iniciar el login'
      loading.value = false
      throw err
    }
  }

  async function logout(): Promise<void> {
    loading.value = true
    error.value = null

    try {
      await $fetch('/api/auth/bluesky/logout', { method: 'POST' })
    }
    catch (err: any) {
      error.value = err?.data?.statusMessage || err?.message || 'Error al cerrar sesión'
    }
    finally {
      user.value = null
      clearNuxtData('bsky-session')
      clearNuxtData('timeline-initial')
      loading.value = false
    }
  }

  const isAuthenticated = computed(() => Boolean(user.value?.did))

  return {
    user,
    loading,
    error,
    isAuthenticated,
    fetchSession,
    login,
    logout,
  }
}