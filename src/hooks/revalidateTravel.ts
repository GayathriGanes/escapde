import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

type SluggedDoc = { slug?: string | null }

export const revalidateTravelChange =
  (listTag: string): CollectionAfterChangeHook =>
  ({ doc, previousDoc }) => {
    revalidateTag(listTag, 'max')
    const currentSlug = (doc as SluggedDoc).slug
    const previousSlug = (previousDoc as SluggedDoc | undefined)?.slug
    if (currentSlug) revalidateTag(`${listTag}:${currentSlug}`, 'max')
    if (previousSlug && previousSlug !== currentSlug) {
      revalidateTag(`${listTag}:${previousSlug}`, 'max')
    }
    return doc
  }

export const revalidateTravelDelete =
  (listTag: string): CollectionAfterDeleteHook =>
  ({ doc }) => {
    revalidateTag(listTag, 'max')
    const slug = (doc as SluggedDoc).slug
    if (slug) revalidateTag(`${listTag}:${slug}`, 'max')
    return doc
  }
