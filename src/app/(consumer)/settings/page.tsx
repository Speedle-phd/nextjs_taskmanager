import { oidcClient } from '@/features/oidc/server'
import SettingsList from './SettingsList'

// Never prerendered: the Docker build runs without the Pocket ID settings.
export const dynamic = 'force-dynamic'

export default function SettingsPage() {
   return <SettingsList ssoEnabled={oidcClient !== null} />
}
