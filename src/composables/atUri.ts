export function useAtUri(uri?: string | null) {
  if (!uri || !uri.startsWith('at://'))
    return null

  const parts = uri.replace('at://', '').split('/')
  const [did, collection, rkey] = parts
  if (!did || !collection || !rkey)
    return null

  return { did, collection, rkey }
}