export function useUnreadNotifications(pollIntervalMs = 60_000) {
  const count = useState<number>('bsky-unread-notifications-count', () => 0)
  const loading = useState<boolean>('bsky-unread-notifications-loading', () => false)

  let timer: ReturnType<typeof setInterval> | null = null
  let activeConsumers = 0

  async function refresh() {
    if (!import.meta.client || loading.value)
      return

    loading.value = true
    try {
      const res = await $fetch<{ count: number }>('/api/notifications/unread', {
        // Evita ruido en consola si el usuario aún no tiene sesión activa
        retry: false,
      })
      count.value = Number(res?.count ?? 0)
    }
    catch (err: any) {
      if (err?.statusCode === 401) {
        count.value = 0
      }
      else {
        console.warn('[notifications/unread] Error al consultar contador:', err)
      }
    }
    finally {
      loading.value = false
    }
  }

  function clear() {
    count.value = 0
  }

  function startPolling() {
    if (!import.meta.client)
      return

    activeConsumers += 1
    if (timer)
      return

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refresh()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    void refresh()

    timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh()
      }
    }, pollIntervalMs)

    // Guardamos referencia limpia en el cierre vía stopPolling
    stopCleanup = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }

  let stopCleanup: (() => void) | null = null

  function stopPolling() {
    if (!import.meta.client)
      return

    activeConsumers = Math.max(0, activeConsumers - 1)
    if (activeConsumers > 0)
      return

    if (timer) {
      clearInterval(timer)
      timer = null
    }
    stopCleanup?.()
    stopCleanup = null
  }

  async function markAsSeen(seenAt?: string) {
  if (!import.meta.client)
    return

  try {
    await $fetch<{ ok: boolean, seenAt: string }>('/api/notifications/seen', {
      method: 'POST',
      body: seenAt ? { seenAt } : {},
      retry: false,
    })
    count.value = 0
  }
  catch (err: any) {
    if (err?.statusCode === 401) {
      count.value = 0
    }
    else {
      console.warn('[notifications/seen] Error al marcar como vistas:', err)
    }
  }
}

  return {
    count,
    loading,
    refresh,
    clear,
    startPolling,
    stopPolling,
    markAsSeen
  }
}