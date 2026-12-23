<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFeedStore } from '~/stores/feed'
import Post from './post/Post.vue'

const feedStore = useFeedStore()
const { posts, loading, hasMore } = storeToRefs(feedStore)

const endOfList = ref<HTMLElement | null>(null)
const refreshing = ref(false)
let observer: IntersectionObserver | null = null

// Carga inicial (funciona en SSR y en cliente sin parpadeos)
const { refresh: refreshInitial } = await useAsyncData(
  'timeline-initial',
  async () => {
    if (posts.value.length === 0) {
      await feedStore.fetchFeed()
    }
    return posts.value
  },
)

function getItemPostUri(item: Record<string, any> | undefined): string | null {
  return item?.post?.uri ?? item?.uri ?? null
}

const timelineItems = computed(() => {
  const raw = posts.value ?? []

  return raw.map((item, index) => {
    const parentUri = item?.reply?.parent?.uri as string | undefined
    if (!parentUri) {
      return {
        ...item,
        _showParent: false,
      }
    }

    const prevItem = index > 0 ? raw[index - 1] : undefined
    const prevUri = getItemPostUri(prevItem)
    const prevParentUri = prevItem?.reply?.parent?.uri as string | undefined

    const alreadyShownRightBefore = prevUri === parentUri || prevParentUri === parentUri

    return {
      ...item,
      _showParent: !alreadyShownRightBefore,
    }
  })
})

function setupObserver() {
  observer?.disconnect()

  if (!endOfList.value)
    return

  observer = new IntersectionObserver(async (entries) => {
    if (entries[0]?.isIntersecting && !loading.value && !refreshing.value && hasMore.value) {
      await feedStore.fetchFeed()
    }
  }, { rootMargin: '100px 0px' })

  observer.observe(endOfList.value)
}

async function handleRefresh() {
  if (loading.value || refreshing.value)
    return

  refreshing.value = true
  try {
    if (typeof feedStore.reset === 'function') {
      feedStore.reset()
    }
    else {
      feedStore.$reset?.()
      posts.value = []
    }

    await refreshInitial()
    if (posts.value.length === 0) {
      await feedStore.fetchFeed()
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
    await nextTick()
    setupObserver()
  }
  finally {
    refreshing.value = false
  }
}

onMounted(() => {
  setupObserver()
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <div>
    <!-- <div class="timeline-toolbar is-flex is-justify-content-flex-end px-3 py-2">
      <button
        type="button"
        class="button is-small is-light"
        :class="{ 'is-loading': refreshing }"
        :disabled="loading || refreshing"
        aria-label="Refrescar timeline"
        @click="handleRefresh"
      >
        <font-awesome :icon="['fas', 'rotate-right']" class="mr-1" />
        Refrescar
      </button>
    </div> -->

    <ul class="timeline-list">
      <li
        v-for="(item, index) in timelineItems"
        :key="item.post?.uri || item.reply?.post?.uri || item.uri || index"
        class="timeline-item"
      >
        <Post
          :post="item"
          :show-parent="item._showParent"
        />
      </li>
    </ul>

    <div ref="endOfList" style="height: 1px;" />

    <p v-if="loading || refreshing" class="has-text-centered is-size-7 py-3">
      Cargando timeline...
    </p>
  </div>
</template>

<style scoped>
.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.timeline-item + .timeline-item {
  border-top: 1px solid rgba(116, 116, 116, 0.25);
}
</style>