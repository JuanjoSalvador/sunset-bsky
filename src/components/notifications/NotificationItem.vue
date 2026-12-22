<script setup lang="ts">
import { useAtUri } from '~/composables/atUri'

const props = defineProps({
  value: {
    type: Object as () => Record<string, any>,
    required: true,
  },
})

const router = useRouter()

const likeUri = ref<string | null>(props.value?.post?.viewer?.like ?? props.value?.viewer?.like ?? null)
const repostUri = ref<string | null>(props.value?.post?.viewer?.repost ?? props.value?.viewer?.repost ?? null)

const reason = computed(() => props.value?.reason as string | undefined)
const authorHandle = computed(() => props.value?.author?.handle as string | undefined)
const authorDisplayName = computed(() => props.value?.author?.displayName || authorHandle.value)

const subjectPost = computed(() => props.value?.subjectPost ?? null)
const currentPostText = computed(() => subjectPost.value?.record?.text as string | undefined)

const postRouteLocation = computed(() => {
  if (reason.value === 'reply') {
    const uriParts = useAtUri(props.value?.uri)
    const handle = authorHandle.value || uriParts?.did
    if (!handle || !uriParts?.rkey)
      return null

    return {
      name: 'profile-handle-post-rkey',
      params: { handle, rkey: uriParts.rkey },
    }
  }

  if (reason.value === 'like' || reason.value === 'repost') {
    const uriParts = useAtUri(props.value?.reasonSubject)
    const handle = subjectPost.value?.author?.handle || uriParts?.did
    if (!handle || !uriParts?.rkey)
      return null

    return {
      name: 'profile-handle-post-rkey',
      params: { handle, rkey: uriParts.rkey },
    }
  }

  return null
})

function openNotificationTarget() {
  if (postRouteLocation.value) {
    router.push(postRouteLocation.value)
    return
  }

  if (reason.value === 'follow' && authorHandle.value) {
    router.push({
      name: 'profile-handle',
      params: { handle: authorHandle.value },
    })
  }
}

function handleLikeToggled(newLikeUri: string | null) {
  likeUri.value = newLikeUri
}

function handleRepostToggled(newRepostUri: string | null) {
  repostUri.value = newRepostUri
}
</script>

<template>
  <li
    class="notification-item"
    :class="{ 'is-clickable': Boolean(postRouteLocation || (reason === 'follow' && authorHandle)) }"
    @click="openNotificationTarget"
  >
    <div v-if="reason === 'follow'">
      <div class="media">
        <div class="media-left">
          <figure class="image is-32x32">
            <img
              v-if="value?.author?.avatar"
              :src="value.author.avatar"
              :alt="authorDisplayName || 'Avatar'"
              class="is-rounded"
            >
          </figure>
        </div>
        <div class="media-content">
          <p class="subtitle is-6">
            <strong>
              <span class="notification-icon follow-icon">
                <font-awesome :icon="['fas', 'user-plus']" class="text-red" />
              </span>
              <NuxtLink
                v-if="authorHandle"
                :to="{ name: 'profile-handle', params: { handle: authorHandle } }"
                @click.stop
              >
                {{ authorDisplayName }}
              </NuxtLink>
              is following you!
            </strong>
          </p>
        </div>
      </div>
      <hr>
    </div>

    <div v-else-if="reason === 'like'">
      <div class="media like-content">
        <div class="media-left">
          <figure class="image is-32x32">
            <img
              v-if="value?.author?.avatar"
              :src="value.author.avatar"
              :alt="authorDisplayName || 'Avatar'"
              class="is-rounded"
            >
          </figure>
        </div>
        <div class="media-content">
          <p class="subtitle is-6">
            <strong>
              <span class="notification-icon like-icon">
                <font-awesome :icon="['fas', 'heart']" class="text-red" />
              </span>
              <NuxtLink
                v-if="authorHandle"
                :to="{ name: 'profile-handle', params: { handle: authorHandle } }"
                @click.stop
              >
                {{ authorDisplayName }}
              </NuxtLink>
              liked your post!
            </strong>
          </p>
          <div v-if="currentPostText" class="notification-post has-text-grey">
            {{ currentPostText }}
          </div>
        </div>
      </div>
      <hr>
    </div>

    <div v-else-if="reason === 'repost'">
      <div class="media repost-content">
        <div class="media-left">
          <figure class="image is-32x32">
            <img
              v-if="value?.author?.avatar"
              :src="value.author.avatar"
              :alt="authorDisplayName || 'Avatar'"
              class="is-rounded"
            >
          </figure>
        </div>
        <div class="media-content">
          <p class="subtitle is-6">
            <strong>
              <span class="notification-icon repost-icon">
                <font-awesome :icon="['fas', 'repeat']" class="text-green" />
              </span>
              <NuxtLink
                v-if="authorHandle"
                :to="{ name: 'profile-handle', params: { handle: authorHandle } }"
                @click.stop
              >
                {{ authorDisplayName }}
              </NuxtLink>
              reposted your post!
            </strong>
          </p>
          <div v-if="currentPostText" class="notification-post has-text-grey">
            {{ currentPostText }}
          </div>
        </div>
      </div>
      <hr>
    </div>

    <div v-else-if="reason === 'reply'">
      <PostHeader
        :author="value?.author"
        :post="value"
        :timestamp="value?.record?.createdAt"
      />
      <PostText
        :text="value?.record?.text || ''"
        :facets="value?.record?.facets"
      />

      <div v-if="value?.embed?.images" align="center" @click.stop>
        <figure v-for="image in value.embed.images" :key="image.thumb" class="image">
          <a :href="image.thumb" target="_blank" rel="noopener noreferrer">
            <img :src="image.thumb" :alt="image.alt || ''">
          </a>
        </figure>
      </div>

      <PostActions
        :post="value"
        :post-cid="value?.cid"
        :post-uri="value?.uri"
        :like-uri="likeUri ?? undefined"
        :repost-uri="repostUri ?? undefined"
        @likeToggled="handleLikeToggled"
        @repostToggled="handleRepostToggled"
      />
      <hr>
    </div>
  </li>
</template>

<style scoped>
.notification-item.is-clickable {
  cursor: pointer;
}

div.notification-post {
  margin-left: 0.25rem;
}

.like-content,
.repost-content {
  font-size: smaller;
}

.notification-icon {
  margin-right: 0.5em;
  font-size: medium;
}

.like-icon {
  color: brown;
}

.repost-icon {
  color: rgb(3, 134, 69);
}
</style>