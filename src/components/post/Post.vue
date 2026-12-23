<script setup lang="ts">
import PostText from './PostText.vue'
import PostHeader from './PostHeader.vue'
import PostActions from './PostActions.vue'

const props = withDefaults(
  defineProps<{
    post: Record<string, any>
    showParent?: boolean
    isPreview?: boolean
  }>(),
  {
    showParent: true,
    isPreview: false,
  },
)

const router = useRouter()
const { open: openReplyModal } = useReplyModal()

const currentPost = computed(() => props.post?.post ?? props.post)

const likeUri = ref<string | undefined>(currentPost.value?.viewer?.like)
const repostUri = ref<string | undefined>(currentPost.value?.viewer?.repost)

const images = computed(() => currentPost.value?.embed?.images ?? [])
const maxColumns = computed(() => images.value.length)

const parentPost = computed(() => {
  if (!props.showParent || props.isPreview)
    return null

  const parent = props.post?.reply?.parent
  // En AT Protocol puede venir como PostView directo o como blocked/notFound
  if (parent?.author && parent?.record)
    return parent

  return null
})

watch(
  () => currentPost.value?.uri,
  () => {
    likeUri.value = currentPost.value?.viewer?.like
    repostUri.value = currentPost.value?.viewer?.repost
  },
)

function handleLikeToggled(newLikeUri: string | undefined) {
  likeUri.value = newLikeUri
}

function handleRepostToggled(newRepostUri: string | undefined) {
  repostUri.value = newRepostUri
}

function handleReplyClicked() {
  if (currentPost.value) {
    openReplyModal(currentPost.value)
  }
}

function openPostByTarget(target: Record<string, any> | undefined) {
  const uri: string | undefined = target?.uri
  const handle: string | undefined = target?.author?.handle
  if (!uri || !handle)
    return

  const rkey = uri.split('/')[4]
  if (!rkey)
    return

  router.push({
    name: 'profile-handle-post-rkey',
    params: {
      handle,
      rkey,
    },
  })
}

function openPost() {
  openPostByTarget(currentPost.value)
}

function openParentPost() {
  openPostByTarget(parentPost.value ?? undefined)
}
</script>

<template>
  <article class="timeline-thread-item">
    <div v-if="parentPost" class="parent-context">
      <Post
        :post="{ post: parentPost }"
        :show-parent="false"
        :is-preview="true"
        class="is-parent-preview"
        @click.stop="openParentPost"
      />
      <div class="thread-connector" aria-hidden="true" />
    </div>

    <div class="current-post post" @click="openPost">
      <PostHeader
        :author="currentPost?.author"
        :post="post"
        :timestamp="currentPost?.record?.createdAt"
      />
      <PostText
        :text="currentPost?.record?.text"
        :facets="currentPost?.record?.facets"
      />

      <div v-if="maxColumns > 0" @click.stop>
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
        v-if="!isPreview"
        :post="currentPost"
        :post-cid="currentPost?.cid"
        :post-uri="currentPost?.uri"
        :like-uri="likeUri"
        :repost-uri="repostUri"
        @likeToggled="handleLikeToggled"
        @repostToggled="handleRepostToggled"
        @replyClicked="handleReplyClicked"
      />
    </div>
  </article>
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
  cursor: pointer;
}

.parent-context {
  position: relative;
  opacity: 0.92;
}

.is-parent-preview {
  font-size: 0.92rem;
}

.thread-connector {
  width: 2px;
  height: 14px;
  background-color: rgba(116, 116, 116, 0.45);
  margin-left: 2.35rem;
  /* alineado con el centro del avatar de 48px */
}
</style>