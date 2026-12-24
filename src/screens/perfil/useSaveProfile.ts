import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { updateProfile } from '@/features/profile/mutations'
import { STRINGS } from '@/lib/strings'

type Patch = Parameters<typeof updateProfile>[1]

/** Saves a piece of your profile and refreshes every place that shows it. */
export function useSaveProfile(userId: string | undefined) {
  const client = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(patch: Patch): Promise<void> {
    if (!userId) return
    setBusy(true)
    try {
      await updateProfile(userId, patch)
      await client.invalidateQueries({ queryKey: ['bootstrap'] })
      await client.invalidateQueries({ queryKey: ['members'] })
      setError(null)
    } catch {
      setError(STRINGS.erro.generico)
    } finally {
      setBusy(false)
    }
  }

  return { save, busy, error, clearError: () => setError(null) }
}
