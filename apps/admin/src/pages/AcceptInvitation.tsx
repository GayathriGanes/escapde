import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import {
  ApiError,
  invitationsApi,
  type ApiInvitationVerifyResponse,
} from '../lib/api'

export const AcceptInvitation: React.FC = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = (searchParams.get('token') || '').trim()

  const [verifying, setVerifying] = useState(true)
  const [verifyState, setVerifyState] = useState<ApiInvitationVerifyResponse | null>(null)
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [acceptedResult, setAcceptedResult] = useState<{
    email: string
    name: string
    roleName: string
  } | null>(null)

  useEffect(() => {
    let active = true
    if (!token) {
      setVerifyState({
        valid: false,
        status: 'INVALID',
        error: 'Invitation token is missing from the link.',
      })
      setVerifying(false)
      return
    }

    setVerifying(true)
    invitationsApi
      .verify(token)
      .then((res) => {
        if (!active) return
        setVerifyState(res)
        if (res.invitation?.name) {
          setFullName(res.invitation.name)
        }
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError) {
          setVerifyState({
            valid: false,
            status: (err.details?.status as ApiInvitationVerifyResponse['status']) || 'INVALID',
            error: err.message,
          })
        } else {
          setVerifyState({
            valid: false,
            status: 'ERROR',
            error: 'Unable to reach verification service. Please try again shortly.',
          })
        }
      })
      .finally(() => {
        if (active) setVerifying(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const hasMinLen = password.length >= 12
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasDigit = /[0-9]/.test(password)
  const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~]/.test(password)
  const passwordsMatch = password.length > 0 && password === confirmPassword

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')

    if (!hasMinLen || !hasUpper || !hasLower || !hasDigit || !hasSpecial) {
      setSubmitError('Please satisfy all password complexity rules before activating your account.')
      return
    }

    if (!passwordsMatch) {
      setSubmitError('Password confirmation does not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await invitationsApi.accept({
        token,
        name: fullName.trim() || undefined,
        password,
      })
      setAcceptedResult({
        email: res.user.email,
        name: res.user.name,
        roleName: res.user.roleName,
      })
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Failed to accept invitation. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[#FAF8F4] text-[#29271F]">
      {/* Left presentation panel */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-between border-r border-[#3C451F] bg-[#292F17] p-12 text-[#FAF8F4] relative overflow-hidden">
        <div className="absolute top-1/4 -left-20 h-72 w-72 rounded-full bg-[#647332]/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-20 h-72 w-72 rounded-full bg-[#915C27]/15 blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 relative z-10">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D4AF6A]/30 bg-[#915C27] shadow-sm">
            <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#FFFDFC] font-display">
              Escapde Travels
            </h1>
            <p className="text-xs text-[#BDB3A5]">Admin Portal Onboarding</p>
          </div>
        </div>

        <div className="my-auto max-w-md space-y-5 relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#7C8E40] bg-[#3C451F] px-3.5 py-1 text-xs font-semibold text-[#D4DFB1]">
            <ShieldCheck className="h-4 w-4 text-[#B8C983]" />
            Single-Use Verified Invitation
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#FFFDFC] font-display leading-tight">
            Activate your team workspace.
          </h2>
          <p className="text-sm text-[#DDD6CB] leading-relaxed">
            Accept your encrypted invitation, choose a strong password, and gain immediate role-scoped access to Escapde Travels operations.
          </p>
        </div>

        <div className="relative z-10 border-t border-[#3C451F] pt-6 text-xs text-[#BDB3A5]">
          Passwords are hashed locally via Bcrypt (work factor 12). Tokens are single-use and expire automatically.
        </div>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          {verifying ? (
            <div className="rounded-3xl border border-[#DDD6CB] bg-[#FFFDFC] p-8 text-center shadow-sm">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-[#DDD6CB] border-t-[#915C27]" />
              <p className="text-sm font-semibold text-[#29271F]">Verifying invitation token...</p>
              <p className="mt-1 text-xs text-[#746B60]">
                Checking token validity and role assignment.
              </p>
            </div>
          ) : acceptedResult ? (
            <div className="rounded-3xl border border-[#D4DFB1] bg-[#FFFDFC] p-8 shadow-sm space-y-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF0D8] text-[#505C28] border border-[#D4DFB1]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#29271F] font-display">
                  Account Activated
                </h2>
                <p className="mt-1.5 text-xs text-[#746B60] leading-relaxed">
                  Welcome to Escapde Travels, <strong className="text-[#29271F]">{acceptedResult.name}</strong>. Your account is now active with the{' '}
                  <strong className="text-[#29271F]">{acceptedResult.roleName}</strong> role.
                </p>
              </div>
              <div className="rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-3.5 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#746B60]">Email:</span>
                  <span className="font-mono font-semibold text-[#29271F]">{acceptedResult.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#746B60]">Assigned Role:</span>
                  <span className="font-semibold text-[#505C28]">{acceptedResult.roleName}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#915C27] hover:bg-[#74481E] py-3 text-sm font-semibold text-[#FFFDFC] transition-colors shadow-xs"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : !verifyState?.valid || !verifyState.invitation ? (
            <div className="rounded-3xl border border-[#E6C5BF] bg-[#FFFDFC] p-8 shadow-sm space-y-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF2F0] text-[#A33E32] border border-[#E6C5BF]">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FBF2F0] border border-[#E6C5BF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8F3526]">
                  {verifyState?.status || 'INVALID'}
                </span>
                <h2 className="mt-2 text-xl font-bold text-[#29271F] font-display">
                  Invitation Unavailable
                </h2>
                <p className="mt-1.5 text-xs text-[#746B60] leading-relaxed">
                  {verifyState?.error || 'This invitation link is invalid or no longer active.'}
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] hover:bg-[#F2EEE7] py-2.5 text-xs font-semibold text-[#29271F] transition-colors"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#DDD6CB] bg-[#FFFDFC] p-7 sm:p-8 shadow-sm">
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0D8] border border-[#D4DFB1] px-2.5 py-0.5 text-[11px] font-semibold text-[#3C451F]">
                  <UserCheck className="h-3 w-3" />
                  Invited as {verifyState.invitation.role.name}
                </span>
                <h2 className="mt-3 text-2xl font-bold text-[#29271F] font-display">
                  Complete Your Setup
                </h2>
                <p className="mt-1 text-xs text-[#746B60]">
                  Set your password to activate your Escapde Travels Admin account.
                </p>
              </div>

              {submitError && (
                <div className="mb-4 rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] p-3 text-xs font-medium text-[#8F3526]">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Invited Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8476]" />
                    <input
                      type="email"
                      value={verifyState.invitation.email}
                      disabled
                      className="w-full rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] py-2.5 pl-9 pr-3 text-sm text-[#514A41] cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={120}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2.5 text-sm text-[#29271F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Create Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8476]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Minimum 12 characters"
                      className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-3 text-sm text-[#29271F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8476]" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-3 text-sm text-[#29271F]"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-3 text-[11px] space-y-1">
                  <p className="font-semibold text-[#514A41]">Password requirements:</p>
                  <div className="grid grid-cols-2 gap-1">
                    <span className={hasMinLen ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • 12+ characters
                    </span>
                    <span className={hasUpper ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • Uppercase (A–Z)
                    </span>
                    <span className={hasLower ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • Lowercase (a–z)
                    </span>
                    <span className={hasDigit ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • Number (0–9)
                    </span>
                    <span className={hasSpecial ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • Special character
                    </span>
                    <span className={passwordsMatch ? 'text-[#505C28] font-semibold' : 'text-[#8E8476]'}>
                      • Passwords match
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#915C27] hover:bg-[#74481E] py-3 text-sm font-semibold text-[#FFFDFC] transition-colors disabled:opacity-50 shadow-xs"
                >
                  {submitting ? 'Activating Account...' : 'Accept Invitation & Activate Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
