import type { User } from '@supabase/supabase-js'
import { getSupabaseClient } from '../../lib/supabase'

export interface AccountProfile {
  id: string
  name: string
  email: string
}

export interface RegistrationResult {
  account: AccountProfile
  requiresEmailConfirmation: boolean
}

export function accountProfileFromUser(user: User): AccountProfile {
  const metadataName = user.user_metadata.full_name
  const name = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim()
    : user.email?.split('@')[0] ?? 'Athlete'

  return { id: user.id, name, email: user.email ?? '' }
}

export async function registerAccount(name: string, email: string, password: string): Promise<RegistrationResult> {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { full_name: name.trim() } },
  })

  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Supabase did not return a user. Please try signing up again.')

  return {
    account: accountProfileFromUser(data.user),
    requiresEmailConfirmation: !data.session,
  }
}

export async function authenticateAccount(email: string, password: string): Promise<AccountProfile> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })

  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Supabase did not return a user. Please try logging in again.')
  return accountProfileFromUser(data.user)
}

export async function signOutAccount(): Promise<void> {
  const { error } = await getSupabaseClient().auth.signOut()
  if (error) throw new Error(error.message)
}
