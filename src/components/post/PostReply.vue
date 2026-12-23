<script setup lang="ts">
const props = defineProps({
  post: Object,
})

const replyTo = ref<{ handle: string, displayName: string } | null>(null)

const parentAuthor = computed(() => props.post?.reply?.parent?.author)
const parentDid = computed(
  () =>
    parentAuthor.value?.did
    || props.post?.record?.reply?.parent?.uri?.split('/')[2]
    || props.post?.post?.record?.reply?.parent?.uri?.split('/')[2],
)

async function loadReplyAuthor() {
  // 1. Si el timeline ya trae handle y displayName, lo usamos directo sin fetch
  if (parentAuthor.value?.handle) {
    replyTo.value = {
      handle: parentAuthor.value.handle,
      displayName: parentAuthor.value.displayName || parentAuthor.value.handle,
    }
    return
  }

  // 2. Fallback: si solo tenemos el DID, consultamos al BFF de Nitro
  if (!parentDid.value) {
    replyTo.value = null
    return
  }

  try {
    const profile = await $fetch<{ handle: string, displayName?: string }>('/api/profile', {
      query: { actor: parentDid.value },
    })
    replyTo.value = {
      handle: profile.handle,
      displayName: profile.displayName || profile.handle,
    }
  }
  catch (error) {
    console.error('Error fetching reply author profile:', error)
    replyTo.value = null
  }
}

watch(
  () => [parentAuthor.value?.handle, parentDid.value],
  () => {
    loadReplyAuthor()
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="replyTo?.handle" class="is-reply reason">
    <font-awesome :icon="['fas', 'reply']" class="post-icon" />
    Reply to
    <NuxtLink
      :to="{ name: 'profile-handle', params: { handle: replyTo.handle } }"
      @click.stop
    >
      {{ replyTo.displayName }}
    </NuxtLink>.
  </div>
</template>

<style scoped>
div.reason {
  margin-left: 4.25rem;
  color: rgb(116, 116, 116);
  font-size: small;
  margin-bottom: 0.5rem;
}

.post-icon {
  margin-right: 0.25rem;
  font-size: x-small;
}

.hidden {
  display: none;
}
</style>