import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

import { SignOutButton } from './sign-out-button'

/** Header auth state, decided from the server-verified session. */
export async function AuthStatus() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  if (!data?.claims) {
    return (
      <Button variant="ghost" size="sm" render={<Link href="/auth/login" />} nativeButton={false}>
        로그인
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" render={<Link href="/saved" />} nativeButton={false}>
        저장한 글
      </Button>
      <Button variant="ghost" size="sm" render={<Link href="/settings" />} nativeButton={false}>
        설정
      </Button>
      <SignOutButton />
    </div>
  )
}
