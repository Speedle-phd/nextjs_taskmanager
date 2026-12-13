import { ClipboardCheck, LayoutDashboard, Settings, StickyNote, Users, type LucideIcon } from 'lucide-react'

export type NavItem = { href: string; label: string; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
   { href: '/', label: 'Dashboard', icon: LayoutDashboard },
   { href: '/tasks', label: 'Tasks', icon: ClipboardCheck },
   { href: '/teams', label: 'Teams', icon: Users },
   { href: '/sticky-notes', label: 'Notes', icon: StickyNote },
   { href: '/settings', label: 'Settings', icon: Settings },
]

/** A nav item is current on its own page and on pages below it (the dashboard only on `/`). */
export const isCurrent = (href: string, path: string) =>
   href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`)
