<script setup lang="ts">
import NotificationItem from './notifications/NotificationItem.vue'

interface NotificationsResponse {
  notifications: Array<Record<string, any>>
  cursor: string | null
}

const loadingMore = ref(false)
const extraNotifications = ref<Array<Record<string, any>>>([])
const pageCursor = ref<string | null>(null)
const hasMore = ref(true)
const endOfList = ref<HTMLElement | null>(null)

let observer: IntersectionObserver | null = null

const { data: initialData, pending, refresh } = await useAsyncData<NotificationsResponse>(
  'notifications-initial',
  () => {
    const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined
    return $fetch<NotificationsResponse>('/api/notifications', {
      headers,
      query: { limit: 20 },
    })
  },
  {
    default: () => ({ notifications: [], cursor: null }),
  },
)

const notificationsData = computed(() => [
  ...(initialData.value?.notifications ?? []),
  ...extraNotifications.value,
])

watch(
  initialData,
  (val) => {
    extraNotifications.value = []
    pageCursor.value = val?.cursor ?? null
    hasMore.value = Boolean(val?.cursor)
  },
  { immediate: true },
)

async function fetchMore() {
  if (pending.value || loadingMore.value || !hasMore.value || !pageCursor.value)
    return

  loadingMore.value = true
  try {
    const response = await $fetch<NotificationsResponse>('/api/notifications', {
      query: {
        limit: 20,
        cursor: pageCursor.value,
      },
    })

    const items = response?.notifications ?? []
    extraNotifications.value.push(...items)

    if (response?.cursor) {
      pageCursor.value = response.cursor
      hasMore.value = true
    }
    else {
      pageCursor.value = null
      hasMore.value = false
      observer?.disconnect()
    }
  }
  catch (error) {
    console.error('Error fetching more notifications:', error)
  }
  finally {
    loadingMore.value = false
  }
}

onMounted(() => {
  if (!hasMore.value || !endOfList.value)
    return

  observer = new IntersectionObserver(
    async (entries) => {
      if (entries[0]?.isIntersecting && !pending.value && !loadingMore.value && hasMore.value) {
        await fetchMore()
      }
    },
    { rootMargin: '100px 0px' },
  )

  observer.observe(endOfList.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <div>
    <ul>
      <NotificationItem
        v-for="(notification, idx) in notificationsData"
        :key="notification.uri || `${notification.author?.did}-${notification.indexedAt}-${idx}`"
        :value="notification"
      />
    </ul>

    <div ref="endOfList" style="height: 1px;" />

    <p v-if="pending || loadingMore" class="has-text-centered is-size-7 py-3">
      Cargando notificaciones...
    </p>
  </div>
</template>