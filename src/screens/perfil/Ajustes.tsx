import { useState } from 'react'
import { Link } from 'react-router'
import { ScenerySwitch } from '@/features/aquarium/ScenerySwitch'
import { signOut } from '@/features/auth/api'
import { useSession } from '@/features/auth/AuthProvider'
import { fishOf, habitatOf } from '@/features/fish/catalog'
import { colourOf } from '@/features/fish/colours'
import { useBootstrap } from '@/features/profile/useBootstrap'
import { useInstallPrompt } from '@/features/pwa/useInstallPrompt'
import { ThemePicker } from '@/features/theme/ThemePicker'
import { formatBuildDate } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { APP_VERSION, BUILD_DATE } from '@/lib/version'
import { SyncPill } from '@/screens/hoje/SyncPill'
import { Button } from '@/ui/Button'
import { Close } from '@/ui/icons'
import { Waterside } from '@/ui/Waterside'
import { BottleManager } from './BottleManager'
import { GroupInfo } from './GroupInfo'
import { NameAndColour } from './NameAndColour'
import { useSaveProfile } from './useSaveProfile'

/** Everything you can change, under your own fish: a new theme or no scenery shows in the water at once. */
export function Ajustes() {
  const { session } = useSession()
  const userId = session?.user.id
  const { data } = useBootstrap(userId)
  const saving = useSaveProfile(userId)
  const { install, iphone } = useInstallPrompt()
  const [leaving, setLeaving] = useState(false)
  const profile = data?.profile
  if (!userId || !profile) return null
  const fish = fishOf(profile.fish_variant)
  const biome = habitatOf(fish) === 'salt' ? 'mar' : 'rio'

  return (
    <Waterside
      water={{ biome, floorMl: 2000, cast: [{ key: userId, fish, colour: colourOf(profile.fish_variant), ml: 1000 }] }}
      shorePx={470}
      head={
        <div className="px-5 pt-1">
          <div className="flex min-h-11 items-center justify-between">
            <h1 className="text-[26px] leading-8 font-extrabold">{STRINGS.aquario.ajustes}</h1>
            <Link
              to="/aquario"
              aria-label={STRINGS.aquario.fechar}
              className="-mr-2.5 flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-[0.94]"
            >
              <Close size={24} strokeWidth={2.6} />
            </Link>
          </div>
          <SyncPill groupId={data?.groupId} />
        </div>
      }
    >
      <div className="space-y-10 pt-4">
        <NameAndColour name={profile.display_name} accent={profile.accent} saving={saving} />
        <div className="space-y-4">
          <ThemePicker water={biome} />
          <ScenerySwitch />
        </div>
        <BottleManager userId={userId} />
        <GroupInfo groupId={data?.groupId} />
        <div>
          {install ? (
            <Button variant="ghost" className="mb-3" onClick={() => void install()}>
              {STRINGS.perfil.instalar}
            </Button>
          ) : null}
          {iphone ? <p className="mb-4 text-[15px] leading-5 font-semibold text-ink-2">{STRINGS.perfil.instalarDica}</p> : null}
          <Button variant={leaving ? 'armed' : 'danger'} onClick={() => (leaving ? void signOut() : setLeaving(true))}>
            {leaving ? STRINGS.perfil.sairMesmo : STRINGS.auth.sair}
          </Button>
          <p className="mt-5 text-center text-[13px] leading-[18px] font-semibold text-ink-2">
            {STRINGS.perfil.sobre(APP_VERSION, formatBuildDate(BUILD_DATE))}
          </p>
        </div>
      </div>
    </Waterside>
  )
}
