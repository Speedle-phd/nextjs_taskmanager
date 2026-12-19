import type { ConnectError, LoginError } from './rules'

// The URL carries only the code; anything that isn't listed here shows nothing.
export const LOGIN_ERRORS: Record<LoginError, string> = {
   not_in_group: 'Your Pocket ID account has no access to this app. Ask the admin to add you.',
   email_taken:
      'An account with your email address already exists. Log in with your password and connect Pocket ID in the settings, or ask the admin.',
   account_deleted: 'This account was deleted, so you can’t log in with it. Ask the admin if you need access.',
   no_email: 'Your Pocket ID account has no email address. Add one there, then try again.',
   failed: 'The Pocket ID login failed or expired. Please try again.',
}

export const CONNECT_ERRORS: Record<ConnectError, string> = {
   not_in_group: 'This Pocket ID account has no access to this app. Ask the admin to add it.',
   account_deleted: LOGIN_ERRORS.account_deleted,
   already_connected: 'Your account is already connected to Pocket ID.',
   subject_taken: 'This Pocket ID account is already connected to another account.',
   other_user: 'You switched accounts while connecting. Nothing was changed. Please start again.',
   failed: 'Connecting Pocket ID failed or expired. Please try again.',
}

export const errorMessage = (messages: Record<string, string>, code: string | string[] | undefined) =>
   typeof code === 'string' && Object.hasOwn(messages, code) ? messages[code] : null
