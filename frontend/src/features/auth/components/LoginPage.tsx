import axios from 'axios'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '../../../theme/ThemeToggle'
import { login } from '../authApi'
import { getAuthUser } from '../auth'
import { setToken } from '../tokenStorage'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const existingUser = getAuthUser()

  const [email, setEmail] = useState('manager@officeflow.local')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (existingUser) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const result = await login({
        email,
        password: password || undefined,
      })

      setToken(result.token)

      const redirectTo =
        (location.state as { from?: string } | null)?.from ??
        (result.role === 'Manager' ? '/dashboard' : '/')

      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ??
            'Login failed. Check the email and try again.',
        )
      } else {
        setError('Login failed. Check the email and try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-hero bg-[color:var(--of-bg)]">
      <div className="absolute right-0 top-0 z-10 border-b border-l border-[color:var(--of-separator)]">
        <ThemeToggle className="!border-0" />
      </div>

      <div className="of-enter grid w-full lg:grid-cols-[1.15fr_0.85fr]">
        <aside className="hidden flex-col justify-between border-r border-[color:var(--of-separator)] p-10 lg:flex lg:min-h-hero lg:p-14">
          <div>
            <p className="of-section-index">[ TITLE BLOCK / 00 ]</p>
            <p className="mt-6 font-display text-[clamp(2.75rem,6vw,4.5rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-ink-900">
              Office
              <br />
              Flow
            </p>
            <p className="mt-6 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-400">
              DWG · SCALE 1:100 · LEDGER READY
            </p>
          </div>
          <div className="of-grid-frame grid grid-cols-2">
            <div className="of-grid-cell p-4">
              <p className="of-caption">System</p>
              <p className="mt-2 font-mono text-[0.75rem] leading-relaxed text-ink-500">
                Space reservation terminal. Desks, rooms, parking — UTC ledger.
              </p>
            </div>
            <div className="of-grid-cell p-4">
              <p className="of-caption">Accent</p>
              <p className="mt-2 font-mono text-[0.75rem] uppercase tracking-[0.14em] text-brand-600">
                #0044FF
              </p>
              <p className="mt-1 font-mono text-[0.6875rem] text-ink-400">
                Blueprint ink
              </p>
            </div>
          </div>
        </aside>

        <section className="flex items-center justify-center px-4 py-16 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))] lg:px-12">
          <div className="w-full max-w-[420px] border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-8 sm:p-10">
            <div className="mb-8 space-y-3 border-b border-[color:var(--of-separator)] pb-6 lg:hidden">
              <p className="of-section-index">[00]</p>
              <p className="of-display">OfficeFlow</p>
            </div>

            <div className="mb-8 space-y-2">
              <p className="of-caption">Authentication</p>
              <h1 className="of-title">Sign in</h1>
              <p className="of-body">
                Passwordless demo login by email. Try manager@officeflow.local,
                jan.kowalski@officeflow.local or anna.nowak@officeflow.local
                (password optional).
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block space-y-1.5">
                <span className="of-label">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="of-field"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="of-label">Password (optional)</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="of-field"
                  placeholder="Not required in demo mode"
                  autoComplete="current-password"
                />
              </label>

              {error ? (
                <p className="of-alert-error" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="of-btn-primary w-full py-3.5"
              >
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
