import { defineStore } from 'pinia'

export const useFeedStore = defineStore('feed', () => {
  const posts = ref<any[]>([])
  const cursor = ref<string | undefined>(undefined)
  const loading = ref(false)
  const hasMore = ref(true)

  function reset() {
    posts.value = []
    cursor.value = undefined
    hasMore.value = true
  }

  async function fetchFeed(reset = false) {
    if (loading.value || (!hasMore.value && !reset)) return

    if (reset) {
      posts.value = []
      cursor.value = undefined
      hasMore.value = true
    }

    loading.value = true
    try {
      const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined
      const data = await $fetch<{ feed: any[]; cursor?: string }>('/api/timeline', {
        headers,
        query: cursor.value ? { cursor: cursor.value } : undefined,
      })

      posts.value.push(...data.feed)
      cursor.value = data.cursor
      hasMore.value = Boolean(data.cursor)
    }
    finally {
      loading.value = false
    }
  }

  return { posts, cursor, loading, hasMore, fetchFeed }
})