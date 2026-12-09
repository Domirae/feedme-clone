'use client'

import { useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'

export function SignOutButton() {
  const router = useRouter()

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    // Refresh the server-rendered header so it shows the signed-out state at once.
    router.refresh()
  }

  return (
    <Button variant="ghost" size="sm" onClick={signOut}>
      로그아웃
    </Button>
  )
}
