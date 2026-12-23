<script setup lang="ts">
const props = defineProps<{
  parentPost: Record<string, any>
  placeholder?: string
}>()

const emit = defineEmits<{
  replied: [payload: { uri: string, cid: string }]
}>()

const toast = useToast()
const { user } = useBlueskyAuth()

const text = ref('')
const isSubmitting = ref(false)
const maxLength = 300

const remaining = computed(() => maxLength - text.value.length)
const canSubmit = computed(() =>
  Boolean(user.value)
  && text.value.trim().length > 0
  && text.value.length <= maxLength
  && !isSubmitting.value,
)

// Si el post al que respondemos ya es una respuesta, heredamos su root
const rootRef = computed(() => {
  const existingRoot = props.parentPost?.record?.reply?.root
  if (existingRoot?.uri && existingRoot?.cid) {
    return {
      uri: existingRoot.uri as string,
      cid: existingRoot.cid as string,
    }
  }
  return {
    uri: props.parentPost?.uri as string,
    cid: props.parentPost?.cid as string,
  }
})

const parentRef = computed(() => ({
  uri: props.parentPost?.uri as string,
  cid: props.parentPost?.cid as string,
}))

async function submitReply() {
  if (!canSubmit.value)
    return

  if (!parentRef.value.uri || !parentRef.value.cid || !rootRef.value.uri || !rootRef.value.cid) {
    toast.error({ title: 'Error', message: 'No se pudo identificar el post padre.' })
    return
  }

  isSubmitting.value = true
  try {
    const res = await $fetch<{ uri: string, cid: string }>('/api/post/reply', {
      method: 'POST',
      body: {
        text: text.value,
        parent: parentRef.value,
        root: rootRef.value,
      },
    })

    text.value = ''
    toast.success({ title: 'Respuesta enviada', message: 'Tu respuesta se ha publicado.' })
    emit('replied', res)
  }
  catch (error: any) {
    toast.error({
      title: 'Error al responder',
      message: error?.data?.statusMessage || 'No se pudo publicar tu respuesta.',
    })
  }
  finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <form class="reply-composer mt-3" @submit.prevent="submitReply" @click.stop>
    <div class="field">
      <div class="control">
        <textarea
          v-model="text"
          class="textarea"
          rows="3"
          :maxlength="maxLength"
          :placeholder="placeholder || `Responder a @${parentPost?.author?.handle || 'usuario'}...`"
          :disabled="isSubmitting"
        />
      </div>
    </div>

    <div class="level is-mobile">
      <div class="level-left">
        <span
          class="is-size-7"
          :class="remaining < 20 ? 'has-text-danger' : 'has-text-grey'"
        >
          {{ remaining }}
        </span>
      </div>

      <div class="level-right">
        <button
          type="submit"
          class="button"
          :class="{ 'is-loading': isSubmitting }"
          :disabled="!canSubmit"
        >
          Reply
        </button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.reply-composer textarea {
  resize: vertical;
}
</style>