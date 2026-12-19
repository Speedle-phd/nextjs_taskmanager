import { EyeOff, Fingerprint, KeyRound, UserRound, UserX, type LucideIcon } from 'lucide-react'

export type SettingsSection = {
   href: string
   title: string
   description: string
   icon: LucideIcon
   danger?: boolean
   /** Only listed when login with Pocket ID is set up. */
   ssoOnly?: boolean
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
   { href: '/settings/change-user-info', title: 'Profile', description: 'Your name and email address', icon: UserRound },
   { href: '/settings/change-password', title: 'Password', description: 'Change the password you log in with', icon: KeyRound },
   { href: '/settings/pocket-id', title: 'Pocket ID', description: 'Log in with your Pocket ID account', icon: Fingerprint, ssoOnly: true },
   { href: '/settings/change-visibility', title: 'Privacy', description: 'Whether others can find you by name', icon: EyeOff },
   { href: '/settings/delete-account', title: 'Delete account', description: 'Close your account for good', icon: UserX, danger: true },
]
