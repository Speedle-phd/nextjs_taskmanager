import { EyeOff, KeyRound, UserRound, UserX, type LucideIcon } from 'lucide-react'

export type SettingsSection = { href: string; title: string; description: string; icon: LucideIcon; danger?: boolean }

export const SETTINGS_SECTIONS: SettingsSection[] = [
   { href: '/settings/change-user-info', title: 'Profile', description: 'Your name and email address', icon: UserRound },
   { href: '/settings/change-password', title: 'Password', description: 'Change the password you log in with', icon: KeyRound },
   { href: '/settings/change-visibility', title: 'Privacy', description: 'Whether others can find you by name', icon: EyeOff },
   { href: '/settings/delete-account', title: 'Delete account', description: 'Close your account for good', icon: UserX, danger: true },
]
