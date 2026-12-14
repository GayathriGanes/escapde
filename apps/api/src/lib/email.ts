export interface InvitationEmailInput {
  toEmail: string
  toName: string
  roleName: string
  invitedByName: string
  acceptUrl: string
  expiresAt: Date
}

export interface InvitationEmailResult {
  configured: boolean
  sent: boolean
  provider: string | null
  notice: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function isEmailDeliveryConfigured(): boolean {
  const resendKey = process.env.RESEND_API_KEY?.trim()
  const emailFrom = process.env.EMAIL_FROM?.trim()
  return Boolean(resendKey && emailFrom)
}

export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<InvitationEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim()
  const emailFrom = process.env.EMAIL_FROM?.trim()

  if (!resendKey || !emailFrom) {
    return {
      configured: false,
      sent: false,
      provider: null,
      notice:
        'Transactional email delivery is not configured (set RESEND_API_KEY and EMAIL_FROM on the API service). Copy and share the single-use acceptance link directly with the invited user.',
    }
  }

  const expiryText = input.expiresAt.toUTCString()
  const subject = `You are invited to the Escapde Travels Admin Portal (${input.roleName})`
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #29271F; max-width: 560px; margin: 0 auto; padding: 24px; background: #FAF8F4; border: 1px solid #DDD6CB; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #292F17;">Escapde Travels Admin Portal Invitation</h2>
      <p style="font-size: 14px; line-height: 1.6;">Hello ${escapeHtml(input.toName)},</p>
      <p style="font-size: 14px; line-height: 1.6;">
        ${escapeHtml(input.invitedByName)} has invited you to join the Escapde Travels Admin Portal as
        <strong>${escapeHtml(input.roleName)}</strong>.
      </p>
      <p style="margin: 24px 0;">
        <a href="${escapeHtml(input.acceptUrl)}" style="display: inline-block; padding: 12px 20px; background: #915C27; color: #FFFFFF; text-decoration: none; font-weight: 600; border-radius: 8px;">
          Accept Invitation &amp; Set Password
        </a>
      </p>
      <p style="font-size: 12px; color: #746B60; line-height: 1.5;">
        This single-use link expires on <strong>${escapeHtml(expiryText)}</strong>. If you did not expect this invitation, you can safely ignore this email.
      </p>
    </div>
  `

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [input.toEmail],
        subject,
        html,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      console.error('[Email] Failed to dispatch invitation via Resend:', response.status, errorText)
      return {
        configured: true,
        sent: false,
        provider: 'resend',
        notice:
          'Invitation was saved, but the email provider returned an error. Share the secure single-use invitation link manually or check RESEND_API_KEY / EMAIL_FROM.',
      }
    }

    return {
      configured: true,
      sent: true,
      provider: 'resend',
      notice: `Invitation email sent to ${input.toEmail}.`,
    }
  } catch (err) {
    console.error('[Email] Unexpected error sending invitation:', err)
    return {
      configured: true,
      sent: false,
      provider: 'resend',
      notice:
        'Invitation was saved, but connecting to the email provider failed. Share the single-use invitation link manually.',
    }
  }
}
