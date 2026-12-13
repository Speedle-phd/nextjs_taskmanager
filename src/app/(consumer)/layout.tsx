import AppShell from '@/components/shell/AppShell'

export default function ConsumerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
   return <AppShell>{children}</AppShell>
}
