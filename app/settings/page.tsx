import { redirect } from 'next/navigation'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ProfileForm, type Profile } from '@/features/profile'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()

  // Authorize from the server-verified identity, not client state.
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims) {
    redirect('/auth/login?next=/settings')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, display_name, created_at, updated_at')
    .eq('id', data.claims.sub)
    .single<Profile>()

  return (
    <main className="mx-auto w-full max-w-sm py-10">
      <Card>
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">설정</CardTitle>
          <CardDescription>프로필을 확인하고 표시 이름을 바꿀 수 있습니다</CardDescription>
        </CardHeader>
        <CardContent>
          {profile ? (
            <ProfileForm profile={profile} />
          ) : (
            <p className="text-sm text-muted-foreground">프로필을 불러오지 못했습니다.</p>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
