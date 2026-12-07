import type { ReactNode } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getAuthUser } from '../../features/auth/auth'
import { clearToken } from '../../features/auth/tokenStorage'
import { ThemeToggle } from '../../theme/ThemeToggle'

export function Layout() {
  const navigate = useNavigate()
  const user = getAuthUser()
  const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ') + 'Z'

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-app flex flex-col">
      <header className="of-toolbar">
        <div className="mx-auto flex max-w-[96rem] flex-col border-x border-[color:var(--of-separator)]">
          <div className="flex flex-wrap items-stretch">
            <div className="flex min-w-[12rem] items-center gap-3 border-b border-[color:var(--of-separator)] px-4 py-3 sm:border-b-0 sm:border-r">
              <div className="min-w-0">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.2em] text-brand-600">
                  DWG // OFFICEFLOW
                </p>
                <p className="font-display text-[1.125rem] font-semibold tracking-[-0.03em] text-ink-900">
                  OfficeFlow
                </p>
              </div>
            </div>

            <nav
              className="flex flex-1 flex-wrap items-stretch overflow-x-auto"
              aria-label="Main navigation"
            >
              <NavItem to="/" end index="01">
                Locations
              </NavItem>
              <NavItem to="/reservations" index="02">
                Reservations
              </NavItem>
              {user?.role === 'Tenant' ? (
                <NavItem to="/my-reservations" index="03">
                  My reservations
                </NavItem>
              ) : null}
              {user?.role === 'Manager' ? (
                <>
                  <NavItem to="/manage-locations" index="03">
                    Manage locations
                  </NavItem>
                  <NavItem to="/manage-spaces" index="04">
                    Manage spaces
                  </NavItem>
                  <NavItem to="/manage-floor-plan" index="05">
                    Floor plan
                  </NavItem>
                  <NavItem to="/manage-services" index="06">
                    Manage services
                  </NavItem>
                  <NavItem to="/dashboard" index="07">
                    Ledger
                  </NavItem>
                </>
              ) : null}
            </nav>

            <div className="ml-auto flex items-stretch border-l border-[color:var(--of-separator-soft)]">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                className="of-btn-ghost border-l border-[color:var(--of-separator-soft)]"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="of-cad-statusbar justify-between border-t border-[color:var(--of-separator)]">
            <span>
              USER {user ? `${user.role.toUpperCase()} // ${user.email}` : 'GUEST'}
            </span>
            <span className="hidden sm:inline">SCALE 1:100</span>
            <span className="tabular-nums">UTC {nowLabel}</span>
            <span className="text-brand-600">SYS OK</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[96rem] flex-1 border-x border-[color:var(--of-separator)] bg-[color:var(--of-bg)] px-0">
        <div className="px-4 py-6 sm:px-5 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function NavItem({
  to,
  end,
  index,
  children,
}: {
  to: string
  end?: boolean
  index: string
  children: ReactNode
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        ['of-nav-tab', isActive ? 'of-nav-active' : ''].join(' ')
      }
    >
      <span className="mr-2 text-ink-400">[{index}]</span>
      {children}
    </NavLink>
  )
}
