export interface ReplyResult {
  uri: string
  cid: string
}

export function useReplyModal() {
  const isOpen = useState<boolean>('bsky-reply-modal-open', () => false)
  const parentPost = useState<Record<string, any> | null>('bsky-reply-modal-parent', () => null)
  const lastReplied = useState<ReplyResult | null>('bsky-reply-modal-last-replied', () => null)

  function open(post: Record<string, any>) {
    if (!post?.uri || !post?.cid)
      return

    parentPost.value = post
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function notifyReplied(result: ReplyResult) {
    lastReplied.value = result
    isOpen.value = false
  }

  function reset() {
    isOpen.value = false
    parentPost.value = null
  }

  return {
    isOpen,
    parentPost,
    lastReplied,
    open,
    close,
    notifyReplied,
    reset,
  }
}