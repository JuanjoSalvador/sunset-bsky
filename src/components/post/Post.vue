<script setup lang="ts">
import PostText from './PostText.vue'
import PostHeader from './PostHeader.vue'
import PostActions from './PostActions.vue'

const props = defineProps<{
  post: Record<string, any>
}>()

const router = useRouter()

const currentPost = computed(() => props.post?.post)

const likeUri = ref<string | undefined>(props.post?.post?.viewer?.like ?? null)
const repostUri = ref<string | undefined>(props.post?.post?.viewer?.repost ?? null)

const images = computed(() => currentPost.value?.embed?.images ?? [])
const maxColumns = computed(() => images.value.length)

watch(
  () => props.post?.post?.uri,
  () => {
    likeUri.value = props.post?.post?.viewer?.like ?? null
    repostUri.value = props.post?.post?.viewer?.repost ?? null
  },
)

function handleLikeToggled(newLikeUri: string | undefined) {
  likeUri.value = newLikeUri
}

function handleRepostToggled(newRepostUri: string | undefined) {
  repostUri.value = newRepostUri
}

function openPost() {
  const target = currentPost.value
  const uri: string | undefined = target?.uri
  const handle: string | undefined = target?.author?.handle
  if (!uri || !handle) return

  const rkey = uri.split('/')[4]
  if (!rkey) return

  router.push({
    name: 'profile-handle-post-rkey',
    params: {
      handle,
      rkey,
    },
  })
}
</script>

<template>
  <div class="post" @click="openPost()">
    <PostHeader
      :author="currentPost?.author"
      :post="post"
      :timestamp="currentPost?.record?.createdAt"
    />
    <PostText :text="currentPost?.record?.text" />

    <div v-if="maxColumns > 0">
      <figure
        class="image"
        :class="{ 'is-multi-picture': maxColumns > 1 }"
        :style="{ '--max-columns': maxColumns }"
      >
        <img
          v-for="image in images"
          :key="image.thumb"
          :src="image.thumb"
          :alt="image.alt || ''"
          class="post-picture"
        >
      </figure>
    </div>

    <PostActions
      :post="currentPost"
      :post-cid="currentPost?.cid"
      :post-uri="currentPost?.uri"
      :like-uri="likeUri"
      :repost-uri="repostUri"
      @likeToggled="handleLikeToggled"
      @repostToggled="handleRepostToggled"
    />
  </div>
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

.post {
  padding-top: 0.5rem;
  padding-right: 0.5rem;
  padding-bottom: 0.5rem;
}
</style>