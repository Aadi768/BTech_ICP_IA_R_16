import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, LogOut, ClipboardList, Eye, Fingerprint } from 'lucide-react';
import { useAuth } from '../lib/auth';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
      location.pathname.startsWith(path)
        ? 'bg-[#334155] text-[#E2E8F0]'
        : 'text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#1E293B]'
    }`;

  return (
    <div data-proctor="1" className="min-h-screen bg-[#0F172A] text-[#E2E8F0] flex flex-col">
      <header className="border-b border-[#334155] bg-[#1E293B]/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="inline-flex items-center gap-2 font-semibold text-sm tracking-tight">
              <ShieldCheck className="w-5 h-5 text-[#6366F1]" />
              <span>ProctorGrid</span>
            </Link>

            {user && (
              <nav className="hidden sm:flex items-center gap-1" aria-label="Main navigation">
                {user.role === 'CANDIDATE' && (
                  <Link to="/candidate/exams" className={navLinkClass('/candidate')}>
                    <ClipboardList className="w-4 h-4" />
                    My Exams
                  </Link>
                )}
                {(user.role === 'PROCTOR' || user.role === 'ADMIN') && (
                  <Link to="/proctor/console" className={navLinkClass('/proctor')}>
                    <Eye className="w-4 h-4" />
                    Proctor Console
                  </Link>
                )}
                {user.role === 'ADMIN' && (
                  <>
                    <Link to="/admin/exams" className={navLinkClass('/admin/exams')}>
                      <ClipboardList className="w-4 h-4" />
                      Exams
                    </Link>
                    <Link to="/admin/fingerprints" className={navLinkClass('/admin/fingerprints')}>
                      <Fingerprint className="w-4 h-4" />
                      Fingerprints
                    </Link>
                  </>
                )}
              </nav>
            )}
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-medium text-[#E2E8F0]">{user.name}</div>
                <div className="text-[11px] font-mono text-[#94A3B8]">{user.role}</div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#334155] text-xs font-medium text-[#E2E8F0] hover:bg-[#334155]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
