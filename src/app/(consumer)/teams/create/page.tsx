import { redirect } from 'next/navigation'

// Teams are now created from a dialog on /teams.
export default function CreateTeam() {
   redirect('/teams')
}
