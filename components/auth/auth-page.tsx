import { ShieldCheck } from 'lucide-react'

export function AuthPage({
  page,
  setPage,
  notify,
}: {
  page: string
  setPage: (page: string) => void
  notify: (message: string) => void
}) {
  const isCreate = page === 'Create account'
  const isForgot = page === 'Forgot password'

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
              : isForgot
                ? 'Reset password'
                : 'Welcome back'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isCreate
              ? 'Sign up to get started'
              : isForgot
                ? 'We’ll send you a link to reset it'
                : 'Sign in to continue'}
          </p>
        </div>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            notify(
              'Authentication is a UI prototype and is not connected to an account service.',
            )
          }}
        >
          {isCreate && (
            <label className="form-field">
              <span>Name</span>
              <input className="input" required placeholder="Your name" />
            </label>
          )}
          <label className="form-field">
            <span>Email</span>
            <input className="input" type="email" required placeholder="you@example.com" />
          </label>
          {!isForgot && (
            <label className="form-field">
              <span>Password</span>
              <input
                className="input"
                type="password"
                required
                placeholder="Enter password"
              />
            </label>
          )}
          {isCreate && (
            <label className="form-field">
              <span>Confirm password</span>
              <input
                className="input"
                type="password"
                required
                placeholder="Confirm password"
              />
            </label>
          )}
          <button className="button button-primary mt-1">
            {isCreate
              ? 'Create account'
              : isForgot
                ? 'Send reset link'
                : 'Sign in'}
          </button>
        </form>
        <div className="mt-4 flex justify-center gap-2 text-sm text-slate-500">
          {!isCreate && !isForgot && (
            <button
              className="text-link text-[var(--primary)]"
              onClick={() => setPage('Forgot password')}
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
              >
                Log in
              </button>
            </>
          ) : isForgot ? (
            <button
              className="text-link text-[var(--primary)]"
              onClick={() => setPage('Login')}
            >
              Back to log in
            </button>
          ) : (
            <>
              <span>Don’t have an account?</span>
              <button
                className="text-link text-[var(--primary)]"
                onClick={() => setPage('Create account')}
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
