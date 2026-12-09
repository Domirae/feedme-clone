'use client'

import { BookmarkCheckIcon, BookmarkIcon } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import type { ExtractedPage } from '@/features/extraction'
import { createClient } from '@/lib/supabase/client'

type State =
  | { kind: 'checking' }
  | { kind: 'anon' }
  | { kind: 'unsaved' }
  | { kind: 'saving' }
  | { kind: 'saved'; id: string }

async function findSavedId(url: string): Promise<string | null> {
  const { data } = await createClient().from('saved_articles').select('id').eq('url', url).maybeSingle()
  return data?.id ?? null
}

/** Saves the conversion result to the signed-in user's saved articles. */
export function SaveButton({ page }: { page: ExtractedPage }) {
  const [state, setState] = useState<State>({ kind: 'checking' })
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    let active = true
    void (async () => {
      const { data } = await createClient().auth.getClaims()
      if (!data?.claims) {
        if (active) setState({ kind: 'anon' })
        return
      }
      const id = await findSavedId(page.url)
      if (active) setState(id ? { kind: 'saved', id } : { kind: 'unsaved' })
    })()
    return () => {
      active = false
    }
  }, [page.url])

  async function save() {
    setState({ kind: 'saving' })
    const { url, title, author, domain, favicon, markdown } = page
    const { data, error } = await createClient()
      .from('saved_articles')
      .insert({ url, title, author, domain, favicon, markdown })
      .select('id')
      .single()
    if (data) {
      setState({ kind: 'saved', id: data.id })
      return
    }
    // Already saved elsewhere (unique per user and URL): point at the existing one.
    const existing = error?.code === '23505' ? await findSavedId(url) : null
    if (existing) {
      setState({ kind: 'saved', id: existing })
      return
    }
    setState({ kind: 'unsaved' })
    toast.error('저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
  }

  function onClick() {
    if (state.kind === 'anon') router.push(`/auth/login?next=${encodeURIComponent(pathname)}`)
    else if (state.kind === 'saved') router.push(`/saved/${state.id}`)
    else if (state.kind === 'unsaved') void save()
  }

  const saved = state.kind === 'saved'
  return (
    <Button
      variant="secondary"
      size="sm"
      className="rounded-full px-3.5"
      disabled={state.kind === 'checking' || state.kind === 'saving'}
      onClick={onClick}
    >
      {saved ? <BookmarkCheckIcon data-icon="inline-start" /> : <BookmarkIcon data-icon="inline-start" />}
      {saved ? '저장됨' : state.kind === 'saving' ? '저장 중…' : '저장'}
    </Button>
  )
}
