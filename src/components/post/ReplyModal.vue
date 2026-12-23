<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean
  parentPost: Record<string, any> | null
}>()

const emit = defineEmits<{
  close: []
  replied: [payload: { uri: string, cid: string }]
}>()

function close() {
  emit('close')
}

function handleReplied(payload: { uri: string, cid: string }) {
  emit('replied', payload)
  close()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.isOpen) {
    close()
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (!import.meta.client)
      return

    document.documentElement.classList.toggle('is-clipped', open)
    if (open) {
      window.addEventListener('keydown', onKeydown)
    }
    else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
)

onBeforeUnmount(() => {
  if (import.meta.client) {
    document.documentElement.classList.remove('is-clipped')
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen && parentPost"
      class="modal is-active"
      role="dialog"
      aria-modal="true"
      aria-label="Responder al post"
      @click.stop
    >
      <div class="modal-background" @click="close" />

      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title is-size-6">
            Responder a @{{ parentPost.author?.handle || 'usuario' }}
          </p>
          <button
            type="button"
            class="delete"
            aria-label="Cerrar"
            @click="close"
          />
        </header>

        <section class="modal-card-body">
          <div class="parent-preview mb-3">
            <PostHeader :author="parentPost.author" :post="parentPost" />
            <PostText
              :text="parentPost.record?.text || ''"
              :facets="parentPost.record?.facets"
            />
          </div>

          <hr class="my-3">

          <PostReplyComposer
            :parent-post="parentPost"
            @replied="handleReplied"
          />
        </section>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-card {
  max-width: 600px;
  width: calc(100% - 2rem);
}

.parent-preview {
  font-size: 0.9rem;
  opacity: 0.9;
}
</style>