<!-- eslint-disable no-console -->
<script setup lang="ts">
const props = defineProps({
  postCid: {
    type: String,
    required: true,
  },
  likeUri: {
    type: String,
  },
  repostUri: {
    type: String,
  },
  postUri: {
    type: String,
    required: true,
  },
})

const emits = defineEmits(['likeToggled', 'repostToggled', 'replyClicked'])

const toast = useToast()
const { user } = useBlueskyAuth()

const localLikeUri = ref<string | null | undefined>(props.likeUri)
const localRepostUri = ref<string | null | undefined>(props.repostUri || null)
const isLiked = ref(!!props.likeUri)
const isReposted = ref(!!props.repostUri)
const isLiking = ref(false)
const isReposting = ref(false)

watch(
  () => props.likeUri,
  (val) => {
    localLikeUri.value = val
    isLiked.value = Boolean(val)
  },
)

watch(
  () => props.repostUri,
  (val) => {
    localRepostUri.value = val || null
    isReposted.value = Boolean(val)
  },
)

async function toggleLike() {
  if (!user.value || isLiking.value)
    return

  isLiking.value = true
  try {
    if (isLiked.value && localLikeUri.value) {
      await $fetch('/api/post/like', {
        method: 'POST',
        body: {
          uri: props.postUri,
          cid: props.postCid,
          likeUri: localLikeUri.value,
        },
      })
      toast.info({ title: 'Like removed', message: 'Like removed successfully' })
      localLikeUri.value = null
      isLiked.value = false
      emits('likeToggled', null)
    }
    else {
      const response = await $fetch<{ liked: boolean, uri: string | null }>('/api/post/like', {
        method: 'POST',
        body: {
          uri: props.postUri,
          cid: props.postCid,
        },
      })
      if (response && response.uri) {
        localLikeUri.value = response.uri
        emits('likeToggled', response.uri)
        isLiked.value = true
      }
      else {
        toast.error({ title: 'Like failed', message: 'Something went wrong while liking this post.' })
        emits('likeToggled', null)
      }
    }
  }
  catch (error: any) {
    console.error('Like error:', error)
    toast.error({
      title: 'Like failed',
      message: error?.data?.statusMessage || 'Something went wrong while liking this post.',
    })
  }
  finally {
    isLiking.value = false
  }
}

async function toggleRepost() {
  if (!user.value || isReposting.value)
    return

  isReposting.value = true
  try {
    if (isReposted.value && localRepostUri.value) {
      await $fetch('/api/post/repost', {
        method: 'POST',
        body: {
          uri: props.postUri,
          cid: props.postCid,
          repostUri: localRepostUri.value,
        },
      })
      toast.success({ title: 'Success!', message: 'Successfully deleted repost.' })
      localRepostUri.value = null
      isReposted.value = false
      emits('repostToggled', null)
    }
    else {
      const response = await $fetch<{ reposted: boolean, uri: string | null }>('/api/post/repost', {
        method: 'POST',
        body: {
          uri: props.postUri,
          cid: props.postCid,
        },
      })
      if (response && response.uri) {
        toast.success({ title: 'Success!', message: 'Successfully reposted post.' })
        localRepostUri.value = response.uri
        emits('repostToggled', response.uri)
        isReposted.value = true
      }
      else {
        toast.error({ title: 'Repost failed', message: 'Something went wrong while reposting this post.' })
        console.error('Repost response does not contain the expected structure.')
        emits('repostToggled', null)
      }
    }
  }
  catch (error: any) {
    console.error('Repost error:', error)
    toast.error({
      title: 'Repost failed',
      message: error?.data?.statusMessage || 'Something went wrong while reposting this post.',
    })
  }
  finally {
    isReposting.value = false
  }
}
</script>

<template>
  <div class="columns is-centered action-buttons is-mobile">
    <div class="column has-text-centered">
      <div>
        <button type="button" class="button" @click.stop="emits('replyClicked')">
          <font-awesome :icon="['far', 'comment']" />
        </button>
      </div>
    </div>
    <div class="column has-text-centered">
      <button
        type="button"
        class="button"
        :disabled="isReposting"
        @click.stop="toggleRepost"
      >
        <font-awesome v-if="!isReposted" :icon="['fas', 'repeat']" />
        <font-awesome v-if="isReposted" :icon="['fas', 'repeat']" class="text-green" />
      </button>
    </div>
    <div class="column has-text-centered">
      <button
        type="button"
        class="button"
        :disabled="isLiking"
        @click.stop="toggleLike"
      >
        <font-awesome v-if="!isLiked" :icon="['far', 'heart']" />
        <font-awesome v-if="isLiked" :icon="['fas', 'heart']" class="text-red" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.text-green {
  color: green;
}

.text-red {
  color: brown;
}

.button {
  border: none !important;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.button:active {
  transform: scale(0.96);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}
</style>