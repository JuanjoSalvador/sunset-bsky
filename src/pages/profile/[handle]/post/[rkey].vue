<script setup lang="ts">
const route = useRoute()

const router = useRouter()

const handle = computed(() => String(route.params.handle || ''))
const rkey = computed(() => String(route.params.rkey || ''))

const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined

const { data: threadData, pending, error, refresh } = await useAsyncData(
  () => `thread-${handle.value}-${rkey.value}`,
  () => $fetch<{
    uri: string
    parent: any
    post: any
    replies: any[]
  }>('/api/thread', {
    headers,
    query: {
      handle: handle.value,
      rkey: rkey.value,
    },
  }),
  {
    watch: [handle, rkey],
  },
)

async function handleReplied() {
  await refresh()
}

const parent = computed(() => threadData.value?.parent ?? null)
const currentPost = computed(() => threadData.value?.post ?? null)
const replies = computed(() => threadData.value?.replies ?? [])

const parentImages = computed(() => parent.value?.post?.embed?.images ?? [])
const currentImages = computed(() => currentPost.value?.embed?.images ?? [])

const likeUri = ref<string | null>(null)
const repostUri = ref<string | null>(null)
const parentLikeUri = ref<string | null>(null)
const parentRepostUri = ref<string | null>(null)

watch(
  threadData,
  (val) => {
    likeUri.value = val?.post?.viewer?.like ?? null
    repostUri.value = val?.post?.viewer?.repost ?? null
    parentLikeUri.value = val?.parent?.post?.viewer?.like ?? null
    parentRepostUri.value = val?.parent?.post?.viewer?.repost ?? null
  },
  { immediate: true },
)

function handleLikeToggled(newLikeUri: string | null) {
  likeUri.value = newLikeUri
}

function handleRepostToggled(newRepostUri: string | null) {
  repostUri.value = newRepostUri
}

function handleParentLikeToggled(newLikeUri: string | null) {
  parentLikeUri.value = newLikeUri
}

function handleParentRepostToggled(newRepostUri: string | null) {
  parentRepostUri.value = newRepostUri
}


function goBack() {
  const hasInternalHistory = import.meta.client && Boolean(window.history.state?.back)

  if (hasInternalHistory) {
    router.back()
    return
  }

  // Fallback si entró directo por URL o en nueva pestaña
  if (handle.value) {
    router.push({ name: 'profile-handle', params: { handle: handle.value } })
    return
  }

  router.push('/')
}
</script>

<template>
  <p v-if="pending" class="has-text-centered py-5">
    Cargando hilo...
  </p>

  <div v-else-if="error" class="notification is-danger is-light">
    No se pudo cargar el post: {{ error.message }}
  </div>

  <template v-else>
    <div class="post-header">
        <button class="button is-text" @click="goBack">
            <span class="icon is-small">
                <font-awesome :icon="['fa', 'arrow-left']" class="list-icon" /> 
            </span>
            <span>Back</span>
        </button>
    </div>
    <div v-if="parent?.post" class="parent">
      <PostHeader
        :author="parent.post.author"
        :post="parent"
      />
      <PostText
        :text="parent.post.record?.text || ''"
        :facets="parent.post.record?.facets"
      />

      <div v-if="parentImages.length > 0">
        <figure
          class="image"
          :class="{ 'is-multi-picture': parentImages.length > 1 }"
          :style="{ '--max-columns': parentImages.length }"
        >
          <img
            v-for="image in parentImages"
            :key="image.thumb"
            :src="image.thumb"
            :alt="image.alt || ''"
          >
        </figure>
      </div>

      <PostActions
        :post="parent.post"
        :post-cid="parent.post.cid"
        :post-uri="parent.post.uri"
        :like-uri="parentLikeUri ?? undefined"
        :repost-uri="parentRepostUri ?? undefined"
        @likeToggled="handleParentLikeToggled"
        @repostToggled="handleParentRepostToggled"
      />
    </div>

    <div v-if="currentPost" class="post">
      <PostHeader
        :author="currentPost.author"
        :post="currentPost"
      />
      <PostText
        :text="currentPost.record?.text || ''"
        :facets="currentPost.record?.facets"
      />

      <div v-if="currentImages.length > 0">
        <figure
          class="image"
          :class="{ 'is-multi-picture': currentImages.length > 1 }"
          :style="{ '--max-columns': currentImages.length }"
        >
          <img
            v-for="image in currentImages"
            :key="image.thumb"
            :src="image.thumb"
            :alt="image.alt || ''"
          >
        </figure>
      </div>

      <PostActions
        :post="currentPost"
        :post-cid="currentPost.cid"
        :post-uri="currentPost.uri"
        :like-uri="likeUri ?? undefined"
        :repost-uri="repostUri ?? undefined"
        @likeToggled="handleLikeToggled"
        @repostToggled="handleRepostToggled"
      />
    </div>

    <div v-if="currentPost">
        <PostReplyComposer :parent-post="currentPost" @replied="handleReplied" />
    </div>

    <div v-if="replies.length > 0" class="reply">
      <hr>
      <Post
        v-for="reply in replies"
        :key="reply.post?.cid || reply.post?.uri"
        :post="reply"
      />
    </div>
  </template>
</template>

<style scoped>
.image {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(max(200px, 100% / var(--max-columns) - 20px), 1fr));
  gap: 0.5rem;
  padding: 0.5rem;
}

.image img {
  width: 100%;
  height: auto;
  object-fit: cover;
  border-radius: 8px;
  display: block;
}

.is-multi-picture img {
  aspect-ratio: 1 / 1 !important;
}

.parent, .reply {
  font-size: small;
}

.post {
  font-size: larger;
}

.post-header {
  font-size: larger;
  min-height: 5vh;
}

.post-header > button {
    text-decoration: none;
}
</style>