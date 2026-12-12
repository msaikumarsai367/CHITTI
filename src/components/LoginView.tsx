import React, { useState } from 'react';
import { useChitti } from '../context/ChittiContext';
import { formatINR } from '../data/initialData';

export const LoginView: React.FC = () => {
  const { rules, currentMembers, login, showToast } = useChitti();
  const [role, setRole] = useState<'admin' | 'member'>('admin');
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(role, identifier, pin, staySignedIn);
  };

  const quickLogin = (targetRole: 'admin' | 'member', demoId: string, demoPin: string) => {
    setRole(targetRole);
    setIdentifier(demoId);
    setPin(demoPin);
    login(targetRole, demoId, demoPin, staySignedIn);
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] items-stretch">
      {/* Left Showcase Panel */}
      <section
        className="bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-xl lg:p-section flex flex-col justify-between gap-gutter-xl"
        aria-label="Chitti pool overview"
      >
        <div className="flex items-center gap-gutter-md">
          <div className="w-10 h-10 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              account_balance_wallet
            </span>
          </div>
          <div>
            <span className="font-title text-title-md text-light-on-surface block">
              Chitti Pool Ledger
            </span>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              EST. 15/04/2025 • {currentMembers.length} MEMBERS
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-lg max-w-lg">
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
            Transparent monthly shares &amp; loan tracking.
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Sign in to review every 15th collection cycle, verify active borrower interest, and
            settle monthly dues without manual spreadsheets.
          </p>

          <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md">
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Monthly Share
              </span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {formatINR(rules.fixedShare)}
              </span>
            </div>
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Interest Rate
              </span>
              <span className="font-mono text-headline-md text-light-secondary tabular-nums">
                ₹{rules.interestPer1000}/1k
              </span>
            </div>
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Due Day
              </span>
              <span className="font-mono text-headline-md text-light-primary tabular-nums">
                15th
              </span>
            </div>
          </div>
        </div>

        <p className="font-mono text-mono-sm text-light-on-surface-variant">
          Administered by Ramesh Kumar • Cycle #21 (15/12/2026)
        </p>
      </section>

      {/* Right Sign-In Form */}
      <section
        className="bg-light-surface p-gutter-xl pb-24 flex flex-col items-center justify-center gap-gutter-lg"
        aria-label="Sign in form"
      >
        <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-xl">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">Welcome back</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Choose your portal role to continue.
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant"
            role="tablist"
            aria-label="Account role"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'admin'}
              onClick={() => setRole('admin')}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-lg transition-colors duration-state-change whitespace-nowrap ${
                role === 'admin'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'member'}
              onClick={() => setRole('member')}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-lg transition-colors duration-state-change whitespace-nowrap ${
                role === 'member'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Member
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                {role === 'admin' ? 'Admin mobile or ID' : 'Member mobile or name'}
              </span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                >
                  badge
                </span>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    role === 'admin'
                      ? 'e.g. Ramesh Kumar or 98480 15045'
                      : 'e.g. Lakshmi Devi or 98480 11002'
                  }
                  className="w-full pl-9 pr-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">Security PIN</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                >
                  lock
                </span>
                <input
                  type={showPin ? 'text' : 'password'}
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 4–6 digit PIN"
                  className="w-full pl-9 pr-10 py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label="Toggle PIN visibility"
                  className="absolute right-2 p-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPin ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-gutter-sm">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={staySignedIn}
                  onChange={(e) => setStaySignedIn(e.target.checked)}
                  className="rounded border-light-outline-variant bg-light-surface-container text-light-primary focus:ring-light-primary"
                />
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Stay signed in
                </span>
              </label>
              <button
                type="button"
                onClick={() => showToast('Contact Admin Ramesh Kumar to reset your PIN')}
                className="font-label text-body-sm text-light-primary hover:underline"
              >
                Reset PIN
              </button>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
              <span>
                {role === 'admin' ? 'Open Admin Workspace' : 'View My Member Ledger'}
              </span>
            </button>
          </form>
        </div>

        {/* Direct Quick Access */}
        <div className="w-full max-w-md flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-xs text-body-sm text-light-on-surface-variant">
          <span>Quick sign in:</span>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => quickLogin('admin', 'Ramesh Kumar', '1504')}
              className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-primary hover:bg-light-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
            >
              Admin Portal
            </button>
            <button
              type="button"
              onClick={() => quickLogin('member', 'Lakshmi Devi', '4821')}
              className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-secondary hover:bg-light-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
            >
              Lakshmi Devi
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
