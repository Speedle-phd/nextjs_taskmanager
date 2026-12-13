import { endSession } from '../../../../../../lib/session'

// The session cookie is HttpOnly, so only the server can remove it.
export async function POST() {
   await endSession()
   return Response.json({ message: 'Logged out' })
}
