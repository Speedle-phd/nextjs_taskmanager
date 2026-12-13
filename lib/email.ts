import { EmailParams, MailerSend, Recipient, Sender } from 'mailersend'
export async function sendMail(
   recipientEmail: string,
   subject: string,
   html?: string,
   text?: string,
   recipientName?: string,
) {
   const mailersend = new MailerSend({
      apiKey: process.env.EMAIL_TOKEN!,
   })
   const sender = new Sender('info@speedle.dev')

   const recipient = recipientName
      ? [new Recipient(recipientEmail, recipientName)]
      : [new Recipient(recipientEmail)]

   const emailParams = new EmailParams()
      .setFrom(sender)
      .setSubject(subject)
      .setTo(recipient)

   if (html) {
      emailParams.setHtml(html)
   }
   if (text) {
      emailParams.setText(text)
   }

   await mailersend.email.send(emailParams)
}

const appUrl = (path: string) => new URL(path, process.env.BASE_URL || 'http://localhost:3000').toString()

export async function sendVerificationEmail(email: string, token: string) {
   const link = appUrl(`/api/v1/auth/verify?token=${encodeURIComponent(token)}`)
   await sendMail(
      email,
      'Verify your account',
      `<div>
         <h1>Welcome to Task Manager</h1>
         <p>Click the link below to verify your account. The link is valid for 24 hours.</p>
         <p><a href="${link}">Verify account</a></p>
      </div>`
   )
}

export async function sendPasswordResetEmail(email: string, token: string) {
   const link = appUrl(`/reset-password?token=${encodeURIComponent(token)}`)
   await sendMail(
      email,
      'Reset your Task Manager password',
      `<div>
         <h1>Password reset</h1>
         <p>Someone asked to reset the password for this account. If that was you, choose a new password here
         (the link is valid for 30 minutes and works once):</p>
         <p><a href="${link}">Choose a new password</a></p>
         <p>If you didn't ask for this, you can ignore this email; your password stays the same.</p>
      </div>`
   )
}
