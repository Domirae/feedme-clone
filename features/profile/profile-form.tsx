'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'

import type { Profile } from './types'

export function ProfileForm({ profile }: { profile: Profile }) {
  const [displayName, setDisplayName] = useState(profile.display_name ?? '')
  const [status, setStatus] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setStatus(null)
    const { error } = await createClient()
      .from('profiles')
      .update({ display_name: displayName.trim() || null })
      .eq('id', profile.id)
    setIsSaving(false)
    setStatus(error ? error.message : '저장했습니다')
    if (!error) router.refresh()
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" value={profile.email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display-name">표시 이름</Label>
        <Input
          id="display-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
      <Button type="submit" disabled={isSaving}>
        {isSaving ? '저장 중...' : '저장'}
      </Button>
    </form>
  )
}
