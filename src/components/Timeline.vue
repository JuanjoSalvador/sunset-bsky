<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFeedStore } from '~/stores/feed'
import Post from './post/Post.vue'

const feedStore = useFeedStore()
const { posts, loading, hasMore } = storeToRefs(feedStore)

const endOfList = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

// Carga inicial (funciona en SSR y en cliente sin parpadeos)
if (posts.value.length === 0) {
  await useAsyncData('timeline-initial', () => feedStore.fetchFeed())
}

onMounted(() => {
  observer = new IntersectionObserver(async (entries) => {
    if (entries[0]?.isIntersecting && !loading.value && hasMore.value) {
      await feedStore.fetchFeed()
    }
  }, { rootMargin: '100px 0px' })

  if (endOfList.value) {
    observer.observe(endOfList.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <ul>
    <Post v-for="post in posts" :key="post.post.uri" :post="post" />
  </ul>

  <div ref="endOfList" style="height: 1px;" />
  <p v-if="loading" class="has-text-centered is-size-7 py-3">
    Cargando más posts...
  </p>
</template>