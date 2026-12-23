<script setup lang="ts">
const props = defineProps({
  author: Object,
  // timestamp: String,
  post: Object,
})

const isRepost = computed(
  () => props.post?.reason?.['$type'] === 'app.bsky.feed.defs#reasonRepost',
)

const repostBy = computed(() => props.post?.reason?.by)
const authorHandle = computed(() => props.author?.handle as string | undefined)
const authorDisplayName = computed(() => props.author?.displayName as string | undefined)
const authorAvatar = computed(() => props.author?.avatar as string | undefined)
</script>

<template>
  <div class="reason-container">
    <div v-if="isRepost && repostBy?.handle">
      <font-awesome :icon="['fas', 'repeat']" class="post-icon" />
      Reposted by
      <NuxtLink
        :to="{ name: 'profile-handle', params: { handle: repostBy.handle } }"
        @click.stop
      >
        {{ repostBy.displayName || repostBy.handle }}
      </NuxtLink>
    </div>
  </div>

  <div class="media">
    <div class="media-left">
      <figure class="image is-48x48">
        <img
          v-if="authorAvatar"
          :src="authorAvatar"
          :alt="authorDisplayName || authorHandle || 'Avatar'"
          class="is-rounded"
        >
      </figure>
    </div>
    <div class="media-content">
      <span class="subtitle is-5">
        <NuxtLink
          v-if="authorHandle"
          :to="{ name: 'profile-handle', params: { handle: authorHandle } }"
          @click.stop
        >
          {{ authorDisplayName || authorHandle }}
        </NuxtLink>
        <span v-else>{{ authorDisplayName || 'Usuario' }}</span>
        <p v-if="authorHandle" class="small">
          @{{ authorHandle }}
        </p>
      </span>
    </div>
    <!-- <div class="media-right">
      <a :href="postUri">{{ timestamp }}</a>
    </div> -->
  </div>

  <PostReply :post="post" />
</template>

<style scoped>
div.reason-container {
  margin-bottom: 0.5rem;
  margin-left: 0.5rem;
  font-size: small;
}

div.reason a {
  font-weight: bold;
  color: default;
}

.post-icon {
  margin-right: 0.3rem;
  font-size: small;
  color: rgb(3, 134, 69);
}

span.handle {
  margin-left: 0.5rem;
}

.media {
  margin-left: 0.5rem;
  margin-bottom: 0.15rem;
}

p.small {
  font-size: small;
}
</style>