import type { ExtractedPage } from '@/features/extraction'

/** A conversion result the user kept, frozen at the moment of saving. */
export type SavedArticle = ExtractedPage & {
  id: string
  created_at: string
}

export const SAVED_ARTICLE_COLUMNS = 'id, url, title, author, domain, favicon, markdown, created_at'
