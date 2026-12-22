import { RichText } from '@atproto/api'

export function useRichText(text: string, facets?: any[]) {
  const rt = new RichText({ text, facets })
  const segments = Array.from(rt.segments())

  return { segments }
}