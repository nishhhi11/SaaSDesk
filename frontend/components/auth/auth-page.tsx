'use client'

import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

export function AuthPage({
  page,
  setPage,
  notify,
  onAuthSuccess,
}: {
  page: string
  setPage: (page: string) => void
  notify: (message: string) => void
  onAuthSuccess: () => Promise<void>
}) {
  const isCreate = page === 'Create account'
  const isForgot = page === 'Forgot password'
  const isReset = page === 'Reset password'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const supabase = createSupabaseBrowserClient()

      if (isCreate) {
        if (password !== confirmPassword) {
          setErrorMessage('Passwords do not match.')
          setSubmitting(false)
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
          },
        })

        if (error) {
          setErrorMessage(error.message)
          setSubmitting(false)
          return
        }

        if (data.session) {
          notify('Account created. Welcome to SaaSDesk.')
          await onAuthSuccess()
        } else {
          notify('Account created. Check your email to confirm before signing in.')
          setPage('Login')
        }
      } else if (isForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/?page=Reset+password`,
        })

        if (error) {
          setErrorMessage(error.message)
          setSubmitting(false)
          return
        }

        notify('Password reset link sent to your email.')
        setPage('Login')
      } else if (isReset) {
        if (password !== confirmPassword) {
          setErrorMessage('Passwords do not match.')
          setSubmitting(false)
          return
        }

        const { error } = await supabase.auth.updateUser({ password })
        if (error) {
          setErrorMessage(error.message)
          setSubmitting(false)
          return
        }

        notify('Password updated. You are now signed in.')
        await onAuthSuccess()
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          setErrorMessage(error.message)
          setSubmitting(false)
          return
        }

        notify('Signed in successfully.')
        await onAuthSuccess()
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Authentication request failed.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md pt-8">
      <div className="panel p-6">
        <div className="mb-5 text-center">
          <span className="icon-box mx-auto">
            <ShieldCheck size={18} />
          </span>
          <h2 className="mt-3 text-xl font-semibold tracking-tight">
            {isCreate
              ? 'Create your account'
              : isForgot || isReset
                ? 'Reset password'
                : 'Welcome back'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isCreate
              ? 'Sign up to get started'
              : isForgot
                ? 'We’ll send you a link to reset it'
                : isReset
                  ? 'Enter your new password below'
                  : 'Sign in to continue'}
          </p>
        </div>

        {errorMessage && (
          <div className="notice mb-3 border-red-200 bg-red-50 text-red-700">
            {errorMessage}
          </div>
        )}

        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          {isCreate && (
            <label className="form-field">
              <span>Name</span>
              <input
                className="input"
                required
                placeholder="Your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
          )}
          {!isReset && (
            <label className="form-field">
              <span>Email</span>
              <input
                className="input"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          )}
          {!isForgot && (
            <label className="form-field">
              <span>{isReset ? 'New password' : 'Password'}</span>
              <input
                className="input"
                type="password"
                required
                minLength={6}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {(isCreate || isReset) && (
            <label className="form-field">
              <span>Confirm password</span>
              <input
                className="input"
                type="password"
                required
                minLength={6}
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          )}
          <button
            className="button button-primary mt-1"
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? 'Please wait…'
              : isCreate
                ? 'Create account'
                : isForgot
                  ? 'Send reset link'
                  : isReset
                    ? 'Update password'
                    : 'Sign in'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm text-slate-500">
          {!isCreate && !isForgot && !isReset && (
            <button
              className="text-link text-[var(--primary)]"
              onClick={() => setPage('Forgot password')}
              type="button"
            >
              Forgot password?
            </button>
          )}
          {isCreate ? (
            <>
              <span>Already have an account?</span>
              <button
                className="text-link text-[var(--primary)]"
                onClick={() => setPage('Login')}
                type="button"
              >
                Log in
              </button>
            </>
          ) : isForgot || isReset ? (
            <button
              className="text-link text-[var(--primary)]"
              onClick={() => setPage('Login')}
              type="button"
            >
              Back to log in
            </button>
          ) : (
            <>
              <span>Don’t have an account?</span>
              <button
                className="text-link text-[var(--primary)]"
                onClick={() => setPage('Create account')}
                type="button"
              >
                Create one
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
