import React, { useEffect, useRef, useState } from 'react';
import { useChitti } from '../context/ChittiContext';
import { formatINR } from '../data/initialData';
import type { LedgerFilter, PaymentMethodType } from '../types/chitti';

export const AdminPortalView: React.FC = () => {
  const {
    setView,
    adminPage,
    setAdminPage,
    activeCycleNum,
    setActiveCycleNum,
    rules,
    updateRules,
    activeCycleMembers,
    pastCycles,
    updatePastCycle,
    defaultReceivingMethod,
    setDefaultReceivingMethod,
    toggleMemberPaid,
    setMemberPaymentMethod,
    updateMemberLoan,
    closeMemberLoan,
    deleteMember,
    addMember,
    recordNewLoan,
    markAllPaid,
    updateMemberPassword,
    notices,
    sendNotice,
    autoRemind,
    setAutoRemind,
    openPaymentFlow,
    calcInterest,
    getCycleSharePerMember,
    getCyclePriorPerMember,
    getCyclePriorTotal,
    getCycleMeta,
    showToast,
    logout,
  } = useChitti();

  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Notice state
  const [noticeRecipient, setNoticeRecipient] = useState('all');
  const [noticeViaPhone, setNoticeViaPhone] = useState(true);
  const [noticeViaGmail, setNoticeViaGmail] = useState(true);
  const [noticeMessage, setNoticeMessage] = useState(
    'Chitti Notice: Monthly share ₹200 + loan interest is due on 15/12/2026. Please pay on time.'
  );

  // Password control state
  const [pwdMemberId, setPwdMemberId] = useState<number>(
    activeCycleMembers[0]?.id || 1
  );
  const [pwdPin, setPwdPin] = useState(activeCycleMembers[0]?.pin || '1504');
  const [pwdLocked, setPwdLocked] = useState(!!activeCycleMembers[0]?.locked);

  // Calculator & Loan state
  const [calcLoanAmount, setCalcLoanAmount] = useState(5000);
  const [loanMemberId, setLoanMemberId] = useState<number>(activeCycleMembers[1]?.id || 2);
  const [loanIssueAmount, setLoanIssueAmount] = useState(5000);
  const [loanIssueDate, setLoanIssueDate] = useState('2026-12-15');

  // Add Member state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberLoan, setNewMemberLoan] = useState(0);
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const newMemberNameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const selected = activeCycleMembers.find((m) => m.id === pwdMemberId) || activeCycleMembers[0];
    if (selected) {
      setPwdMemberId(selected.id);
      setPwdPin(selected.pin || String(1000 + ((selected.id * 317) % 9000)));
      setPwdLocked(!!selected.locked);
    }
  }, [pwdMemberId, activeCycleMembers]);

  useEffect(() => {
    if (!activeCycleMembers.some((m) => m.id === loanMemberId) && activeCycleMembers.length > 0) {
      setLoanMemberId(activeCycleMembers[0].id);
    }
  }, [activeCycleMembers, loanMemberId]);

  const meta = getCycleMeta(activeCycleNum);
  const prevMeta = activeCycleNum > 1 ? getCycleMeta(activeCycleNum - 1) : null;
  const sharePerMember = getCycleSharePerMember(activeCycleNum);
  const priorPerMember = getCyclePriorPerMember(activeCycleNum);

  const totalMembers = activeCycleMembers.length;
  let paidCount = 0;
  let shareCollected = 0;
  let interestCollected = 0;
  let totalExpectedInterest = 0;

  activeCycleMembers.forEach((m) => {
    const intr = calcInterest(m.loan);
    totalExpectedInterest += intr;
    if (m.paid) {
      paidCount += 1;
      shareCollected += sharePerMember;
      interestCollected += intr;
    }
  });

  const monthTotal = shareCollected + interestCollected;
  const priorTotal = getCyclePriorTotal(activeCycleNum);
  const cumulativeTotal = priorTotal + monthTotal;
  const pendingCount = totalMembers - paidCount;

  const filteredMembers = activeCycleMembers.filter((m) => {
    if (searchQuery.trim() && !m.name.toLowerCase().includes(searchQuery.trim().toLowerCase())) {
      return false;
    }
    if (ledgerFilter === 'pending' && m.paid) return false;
    if (ledgerFilter === 'borrowers' && m.loan <= 0) return false;
    return true;
  });

  // Build 21-cycle summary rows
  const currentCycleSharePaid = activeCycleMembers
    .filter((m) => m.paid)
    .reduce((sum) => sum + rules.fixedShare, 0);
  const currentCycleIntPaid = activeCycleMembers
    .filter((m) => m.paid)
    .reduce((sum, m) => sum + calcInterest(m.loan), 0);

  let runningTillDate = 0;
  const allCyclesWithTotals = [
    ...pastCycles.map((c) => ({ ...c, isCurrent: false })),
    {
      num: 21,
      date: '15/12/2026',
      pool: currentCycleSharePaid,
      interest: currentCycleIntPaid,
      status: 'Due 15/12',
      isCurrent: true,
    },
  ].map((c) => {
    const mTotal = c.pool + c.interest;
    runningTillDate += mTotal;
    return { ...c, monthTotal: mTotal, tillDate: runningTillDate };
  });

  const openMonthLedger = (num: number) => {
    setActiveCycleNum(num);
    setAdminPage('ledger');
  };

  const handleSend15thReminder = () => {
    if (pendingCount === 0) {
      showToast(`All ${totalMembers} members have already paid`);
    } else {
      showToast(`15th reminder sent to ${pendingCount} pending members`);
    }
  };

  const handleSendNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeMessage.trim()) return;
    sendNotice(noticeRecipient, noticeViaPhone, noticeViaGmail, noticeMessage.trim());
  };

  const handleSavePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdPin.trim()) return;
    updateMemberPassword(pwdMemberId, pwdPin.trim(), pwdLocked);
  };

  const handleRecordLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordNewLoan(loanMemberId, loanIssueAmount, loanIssueDate);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    addMember(newMemberName, newMemberLoan, newMemberPhone, newMemberEmail);
    setNewMemberName('');
    setNewMemberLoan(0);
    setNewMemberPhone('');
    setNewMemberEmail('');
  };

  const calcPreviewInterest = calcInterest(Math.max(0, calcLoanAmount));
  const calcPreviewDue = rules.fixedShare + calcPreviewInterest;
  const calcPreviewPayoff = Math.max(0, calcLoanAmount) + calcPreviewDue;

  const loanIssuePreviewInt = calcInterest(Math.max(0, loanIssueAmount));
  const loanIssuePreviewDue = rules.fixedShare + loanIssuePreviewInt;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm md:gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
          <div className="w-8 h-8 md:w-9 md:h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px] md:text-[20px]" aria-hidden="true">
              account_balance_wallet
            </span>
          </div>
          <div>
            <h1 className="font-title text-title-md text-light-on-surface whitespace-nowrap">
              <span className="hidden md:inline">Chitti Admin Portal</span>
              <span className="md:hidden">Chitti Admin</span>
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
              Started 15/04/2025 • {totalMembers} Members
            </p>
          </div>
        </div>

        {/* Fixed Rule Chips */}
        <div className="hidden xl:flex flex-wrap items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container text-light-on-surface border border-light-outline-variant rounded-full font-label text-body-sm whitespace-nowrap">
            <span className="material-symbols-outlined text-[15px] text-light-primary" aria-hidden="true">
              flag
            </span>
            <span>Start: (15/04/2025)</span>
          </span>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full font-label text-body-sm whitespace-nowrap">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              payments
            </span>
            <span>Share: {formatINR(rules.fixedShare)} / month</span>
          </span>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container text-light-on-surface border border-light-outline-variant rounded-full font-label text-body-sm whitespace-nowrap">
            <span className="material-symbols-outlined text-[15px] text-light-primary" aria-hidden="true">
              percent
            </span>
            <span>Interest: ₹{rules.interestPer1000} / ₹1,000</span>
          </span>
        </div>

        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
          <button
            type="button"
            onClick={() => setView('otp')}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-body-sm md:text-label-lg transition-colors duration-state-change hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]" aria-hidden="true">
              verified_user
            </span>
            <span className="hidden sm:inline">OTPs</span>
          </button>

          <button
            type="button"
            onClick={() => openPaymentFlow(activeCycleMembers.find((m) => !m.paid)?.id || 2, 'monthly', 'admin')}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-body-sm md:text-label-lg transition-colors duration-state-change hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]" aria-hidden="true">
              qr_code_2
            </span>
            <span className="hidden sm:inline">Collect</span>
          </button>

          <button
            type="button"
            onClick={markAllPaid}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm bg-light-primary md:bg-light-surface-container-lowest text-light-on-primary md:text-light-on-surface border border-light-primary md:border-light-outline-variant rounded-full md:rounded font-label text-body-sm md:text-label-lg transition-colors duration-state-change hover:bg-light-primary-container md:hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]" aria-hidden="true">
              done_all
            </span>
            <span>Settle {meta.date.slice(0, 5)}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAdminPage('loans');
              window.setTimeout(() => newMemberNameRef.current?.focus(), 60);
            }}
            className="hidden md:inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              person_add
            </span>
            <span>Add Member</span>
          </button>

          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="inline-flex items-center justify-center p-gutter-xs md:px-gutter-md md:py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-high cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:p-gutter-xl pt-gutter-md pb-24 flex flex-col gap-gutter-md md:gap-gutter-xl">
        {/* 15th-of-Month Quick Reminder Banner */}
        <section
          className="hidden md:flex bg-light-surface-container-lowest border border-light-primary rounded-md p-gutter-lg flex-wrap items-center justify-between gap-gutter-lg"
          aria-label="15th monthly reminder"
        >
          <div className="flex items-center gap-gutter-md">
            <div className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications_active
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  15th Monthly Reminder
                </h2>
                <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-body-sm">
                  Due 15/12/2026 • 4 days left
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {pendingCount === 0
                  ? `All ${totalMembers} members settled for ${meta.date}.`
                  : `${pendingCount} members pending for ${meta.date} (${formatINR(sharePerMember)} fixed share + ₹${rules.interestPer1000}/₹1,000 loan interest).`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={autoRemind}
                onChange={(e) => {
                  setAutoRemind(e.target.checked);
                  showToast(
                    e.target.checked
                      ? 'Auto-reminder enabled for the 15th of every month'
                      : 'Auto-reminder paused'
                  );
                }}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface">
                Auto-remind every 15th
              </span>
            </label>

            <button
              type="button"
              onClick={handleSend15thReminder}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
              <span>Send 15th Reminder</span>
            </button>
          </div>
        </section>

        {/* Admin Separate Pages Navigation */}
        <nav
          className="hidden md:flex bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-gutter-lg pt-gutter-sm flex-wrap items-center justify-between gap-gutter-md"
          aria-label="Admin portal pages"
        >
          <div className="flex flex-wrap items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => setAdminPage('ledger')}
              className={`pb-gutter-sm border-b-2 font-label text-label-lg inline-flex items-center gap-gutter-xs cursor-pointer whitespace-nowrap ${
                adminPage === 'ledger'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                table_rows
              </span>
              <span>Member Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => setAdminPage('months')}
              className={`pb-gutter-sm border-b-2 font-label text-label-lg inline-flex items-center gap-gutter-xs cursor-pointer whitespace-nowrap ${
                adminPage === 'months'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                calendar_month
              </span>
              <span>All Months (21)</span>
            </button>
            <button
              type="button"
              onClick={() => setAdminPage('notices')}
              className={`pb-gutter-sm border-b-2 font-label text-label-lg inline-flex items-center gap-gutter-xs cursor-pointer whitespace-nowrap ${
                adminPage === 'notices'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                campaign
              </span>
              <span>Notices &amp; Passwords</span>
            </button>
            <button
              type="button"
              onClick={() => setAdminPage('loans')}
              className={`pb-gutter-sm border-b-2 font-label text-label-lg inline-flex items-center gap-gutter-xs cursor-pointer whitespace-nowrap ${
                adminPage === 'loans'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                tune
              </span>
              <span>Loans &amp; Rules</span>
            </button>
          </div>

          <label className="pb-gutter-sm inline-flex items-center gap-gutter-sm">
            <span className="font-label text-body-sm text-light-on-surface-variant whitespace-nowrap">
              Viewing Month
            </span>
            <select
              value={activeCycleNum}
              onChange={(e) => openMonthLedger(Number(e.target.value))}
              className="px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-label text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              <option value={21}>#21 — 15/12/2026 (Current)</option>
              {[...pastCycles].reverse().map((c) => (
                <option key={c.num} value={c.num}>
                  #{c.num} — {c.date}
                </option>
              ))}
            </select>
          </label>
        </nav>

        {/* PAGE 1: Member Ledger */}
        {adminPage === 'ledger' && (
          <div className="flex flex-col gap-gutter-md md:gap-gutter-xl">
            {/* Past Month Record Banner */}
            {activeCycleNum < 21 && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-[20px] text-light-secondary" aria-hidden="true">
                    history
                  </span>
                  <p className="font-label text-body-md text-light-on-surface">
                    Viewing past month record: {meta.date} (Cycle #{meta.num})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openMonthLedger(21)}
                  className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-body-sm hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                >
                  Back to Current (15/12/2026)
                </button>
              </div>
            )}

            {/* KPI Summary Row (2x2 on mobile, 4-col on desktop) */}
            <section
              className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm md:gap-gutter-lg items-stretch"
              aria-label="Chitti summary metrics"
            >
              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-xs md:gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    <span className="hidden md:inline">1. Share Amount Collection</span>
                    <span className="md:hidden">Share Collected</span>
                  </span>
                  <span className="hidden md:inline material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                    groups
                  </span>
                </div>
                <p className="font-headline text-headline-md md:text-headline-lg text-light-on-surface tabular-nums">
                  {formatINR(shareCollected)}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {paidCount} of {totalMembers} paid • {formatINR(totalMembers * sharePerMember)} target
                </p>
              </article>

              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-xs md:gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    <span className="hidden md:inline">2. Interest Amount Collection</span>
                    <span className="md:hidden">Interest</span>
                  </span>
                  <span className="hidden md:inline material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                    trending_up
                  </span>
                </div>
                <p className="font-headline text-headline-md md:text-headline-lg text-light-on-surface tabular-nums">
                  {formatINR(interestCollected)}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {formatINR(totalExpectedInterest)} expected (₹{rules.interestPer1000} / ₹1,000)
                </p>
              </article>

              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-xs md:gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    <span className="hidden md:inline">3. This Month Collection</span>
                    <span className="md:hidden">This Month</span>
                  </span>
                  <span className="hidden md:inline material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                    savings
                  </span>
                </div>
                <p className="font-headline text-headline-md md:text-headline-lg text-light-secondary md:text-light-on-surface tabular-nums">
                  {formatINR(monthTotal)}
                </p>
                <p className="font-body text-body-sm text-light-secondary tabular-nums">
                  Share {formatINR(shareCollected)} + Interest {formatINR(interestCollected)}
                </p>
              </article>

              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-xs md:gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    <span className="hidden md:inline">4. Total Collection Till Date</span>
                    <span className="md:hidden">Total Till Date</span>
                  </span>
                  <span className="hidden md:inline material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                    account_balance
                  </span>
                </div>
                <p className="font-headline text-headline-md md:text-headline-lg text-light-primary md:text-light-on-surface tabular-nums">
                  {formatINR(cumulativeTotal)}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  Till {meta.date} ({formatINR(priorTotal)} prior)
                </p>
              </article>
            </section>

            {/* Mobile Quick Money Rules (matching Chitti_Admin___Mobile.html) */}
            <section
              className="md:hidden bg-light-surface-container-lowest border border-light-primary rounded-md p-gutter-md flex flex-col gap-gutter-sm"
              aria-label="Mobile money rules"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface">Money Rules</h2>
                <span className="font-mono text-mono-sm text-light-primary">Live Edit</span>
              </div>
              <div className="grid grid-cols-3 gap-gutter-xs">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Share (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={rules.fixedShare}
                    onChange={(e) => updateRules({ fixedShare: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Int/1k (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={rules.interestPer1000}
                    onChange={(e) => updateRules({ interestPer1000: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Start (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={rules.openingFee}
                    onChange={(e) => updateRules({ openingFee: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums"
                  />
                </label>
              </div>
            </section>

            {/* Full-Width Member Ledger Card (Desktop Table) */}
            <section
              className="hidden md:flex bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex-col"
              aria-label="Member ledger"
            >
              <div className="p-gutter-lg border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    {meta.date} Collection Ledger{activeCycleNum < 21 ? ' (Past Record)' : ''}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {activeCycleNum === 1
                      ? `Opening cycle (15/04/2025): ${formatINR(rules.openingFee)} start fee per member.`
                      : `${formatINR(rules.openingFee)} start (15/04/25) + ${activeCycleNum - 2} months × ${formatINR(rules.fixedShare)} = ${formatINR(priorPerMember)} paid till ${prevMeta?.date}. Due ${meta.date.slice(0, 5)}: ${formatINR(sharePerMember)} + ₹${rules.interestPer1000}/₹1k interest.`}
                  </p>
                </div>

                {/* Filter Controls */}
                <div className="flex items-center gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant">
                  {(['all', 'pending', 'borrowers'] as LedgerFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLedgerFilter(f)}
                      className={`px-gutter-md py-gutter-xs rounded-full font-label text-body-sm transition-colors cursor-pointer whitespace-nowrap capitalize ${
                        ledgerFilter === f
                          ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search & Default Payment Method Bar */}
              <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="relative flex items-center w-full max-w-sm">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search member name..."
                    className="w-full pl-9 pr-gutter-md py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
                <div className="flex items-center gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-sm">
                    <span className="font-label text-body-sm text-light-on-surface-variant">
                      Receiving via
                    </span>
                    <select
                      value={defaultReceivingMethod}
                      onChange={(e) =>
                        setDefaultReceivingMethod(e.target.value as PaymentMethodType)
                      }
                      className="px-gutter-sm py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded font-label text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank">Bank Transfer</option>
                    </select>
                  </label>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
                  </span>
                </div>
              </div>

              {/* Ledger Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                        Member
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant text-right">
                        {prevMeta ? `Paid Till ${prevMeta.date.slice(0, 5)}` : 'Prior Paid'}
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant text-right">
                        {meta.date.slice(0, 5)} Share
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant text-right">
                        Loan Taken
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant text-right">
                        Interest
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant text-right">
                        Total Due
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant">
                        Status
                      </th>
                      <th className="py-gutter-md px-gutter-sm font-label text-body-sm text-light-on-surface-variant">
                        Method
                      </th>
                      <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="py-gutter-xl px-gutter-md text-center font-body text-body-md text-light-on-surface-variant"
                        >
                          No members match the current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((m) => {
                        const interest = calcInterest(m.loan);
                        const totalDue = sharePerMember + interest;
                        const contactMeta = `${m.phone}${m.email ? ` • ${m.email}` : ''}`;
                        const subLine = m.loanNote ? `${m.loanNote} • ${contactMeta}` : contactMeta;

                        return (
                          <tr
                            key={m.id}
                            className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                          >
                            <td className="py-gutter-md px-gutter-md font-label text-body-md text-light-on-surface">
                              <div className="max-w-[185px]">
                                <span>{m.name}</span>
                                <p className="font-body text-body-sm text-light-on-surface-variant break-words">
                                  {subLine}
                                </p>
                              </div>
                            </td>
                            <td className="py-gutter-md px-gutter-sm font-mono text-body-md text-light-on-surface-variant text-right tabular-nums">
                              {formatINR(priorPerMember)}
                            </td>
                            <td className="py-gutter-md px-gutter-sm font-mono text-body-md text-light-on-surface text-right tabular-nums">
                              {formatINR(sharePerMember)}
                            </td>
                            <td className="py-gutter-md px-gutter-sm text-right">
                              <input
                                type="number"
                                min={0}
                                step={500}
                                value={m.loan}
                                aria-label={`Loan taken for ${m.name}`}
                                onChange={(e) => updateMemberLoan(m.id, Number(e.target.value))}
                                className="w-22 px-gutter-xs py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-body-md text-light-on-surface text-right tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                              />
                            </td>
                            <td className="py-gutter-md px-gutter-sm font-mono text-body-md text-light-on-surface text-right tabular-nums">
                              {formatINR(interest)}
                            </td>
                            <td className="py-gutter-md px-gutter-sm font-mono text-label-lg text-light-on-surface text-right tabular-nums">
                              {formatINR(totalDue)}
                            </td>
                            <td className="py-gutter-md px-gutter-sm">
                              <span
                                className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-body-sm ${
                                  m.paid
                                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                                    : 'bg-light-error-container text-light-on-error-container'
                                }`}
                              >
                                {m.paid ? 'Paid' : 'Pending'}
                              </span>
                            </td>
                            <td className="py-gutter-md px-gutter-sm">
                              {m.paid ? (
                                <select
                                  aria-label={`Payment method for ${m.name}`}
                                  value={m.method || 'UPI'}
                                  onChange={(e) =>
                                    setMemberPaymentMethod(
                                      m.id,
                                      e.target.value as PaymentMethodType
                                    )
                                  }
                                  className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                                >
                                  <option value="UPI">UPI</option>
                                  <option value="Cash">Cash</option>
                                  <option value="Bank">Bank</option>
                                </select>
                              ) : (
                                <span className="font-mono text-body-sm text-light-on-surface-variant">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="py-gutter-md px-gutter-md text-right">
                              <div className="inline-flex items-center justify-end gap-gutter-xs">
                                {m.loan > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => closeMemberLoan(m.id)}
                                    className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-secondary font-label text-body-sm hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                                  >
                                    Close Loan
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => toggleMemberPaid(m.id)}
                                  className={`px-gutter-md py-gutter-xs rounded font-label text-body-sm cursor-pointer whitespace-nowrap ${
                                    m.paid
                                      ? 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-high'
                                      : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                                  }`}
                                >
                                  {m.paid ? 'Undo' : 'Mark Paid'}
                                </button>
                                {!m.paid && activeCycleNum === 21 && (
                                  <button
                                    type="button"
                                    onClick={() => openPaymentFlow(m.id, 'monthly', 'admin')}
                                    aria-label={`Collect payment from ${m.name}`}
                                    title="Open payment method screen"
                                    className="p-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-high cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                      qr_code_2
                                    </span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => deleteMember(m.id)}
                                  aria-label={`Delete ${m.name}`}
                                  title="Remove member"
                                  className="p-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error hover:bg-light-error-container hover:text-light-on-error-container transition-colors duration-state-change cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                    delete
                                  </span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Mobile Member Ledger Cards (matching Chitti_Admin___Mobile.html) */}
            <section className="md:hidden flex flex-col gap-gutter-sm" aria-label="Member ledger cards">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">Member Ledger</h2>
                <div className="flex items-center gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant">
                  {(['all', 'pending'] as LedgerFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLedgerFilter(f)}
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm capitalize ${
                        ledgerFilter === f
                          ? 'bg-light-surface-container-lowest text-light-on-surface'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search member..."
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface"
              />

              <div className="flex flex-col gap-gutter-sm">
                {filteredMembers.map((m) => {
                  const intr = calcInterest(m.loan);
                  const due = sharePerMember + intr;
                  return (
                    <article
                      key={m.id}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <p className="font-label text-body-md text-light-on-surface">{m.name}</p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {m.phone}
                          </p>
                        </div>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm ${
                            m.paid
                              ? 'bg-light-secondary-container text-light-on-secondary-container'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {m.paid ? 'Paid' : 'Pending'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
                        <label className="flex flex-col">
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Loan (₹)
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={m.loan}
                            onChange={(e) => updateMemberLoan(m.id, Number(e.target.value))}
                            className="w-full px-gutter-xs py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-sm tabular-nums"
                          />
                        </label>
                        <div>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Interest
                          </span>
                          <p className="font-mono text-body-md text-light-on-surface tabular-nums pt-gutter-xs">
                            {formatINR(intr)}
                          </p>
                        </div>
                        <div>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Total Due
                          </span>
                          <p className="font-mono text-label-lg text-light-primary tabular-nums pt-gutter-xs">
                            {formatINR(due)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-gutter-xs pt-gutter-xs">
                        {m.loan > 0 && (
                          <button
                            type="button"
                            onClick={() => closeMemberLoan(m.id)}
                            className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-body-sm text-light-secondary"
                          >
                            Close Loan
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleMemberPaid(m.id)}
                          className={`flex-1 py-gutter-xs rounded font-label text-body-sm ${
                            m.paid
                              ? 'border border-light-outline-variant text-light-on-surface-variant'
                              : 'bg-light-primary text-light-on-primary'
                          }`}
                        >
                          {m.paid ? 'Undo' : 'Mark Paid'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMember(m.id)}
                          aria-label={`Delete ${m.name}`}
                          className="p-gutter-xs rounded border border-light-outline-variant text-light-error"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* PAGE 2: All Months Records (21) */}
        {adminPage === 'months' && (
          <section
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col"
            aria-label="All months records"
          >
            <div className="p-gutter-lg border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  All Months Records (Apr 2025 – Dec 2026)
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Click Open Ledger on any past month (e.g. 15/11/2026) to view and edit its
                  member records in the same ledger UI.
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                21 cycles
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="py-gutter-md px-gutter-lg font-label text-body-sm text-light-on-surface-variant">
                      Cycle
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                      Due Date
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant text-right">
                      Share Collection
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant text-right">
                      Interest Collection
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant text-right">
                      This Month Total
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant text-right">
                      Total Till Date
                    </th>
                    <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="py-gutter-md px-gutter-lg font-label text-body-sm text-light-on-surface-variant text-right">
                      Open
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {[...allCyclesWithTotals].reverse().map((c) => (
                    <tr
                      key={c.num}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <td className="py-gutter-md px-gutter-lg font-mono text-body-md text-light-on-surface tabular-nums">
                        #{c.num}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-label text-body-md text-light-on-surface tabular-nums">
                        {c.date}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-body-md text-light-on-surface text-right tabular-nums">
                        {c.isCurrent ? (
                          formatINR(c.pool)
                        ) : (
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={c.pool}
                            aria-label={`Share collection for cycle ${c.num}`}
                            onChange={(e) =>
                              updatePastCycle(c.num, 'pool', Number(e.target.value))
                            }
                            className="w-24 px-gutter-xs py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-body-md text-light-on-surface text-right tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                          />
                        )}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-body-md text-light-on-surface-variant text-right tabular-nums">
                        {c.isCurrent ? (
                          formatINR(c.interest)
                        ) : (
                          <input
                            type="number"
                            min={0}
                            step={10}
                            value={c.interest}
                            aria-label={`Interest collection for cycle ${c.num}`}
                            onChange={(e) =>
                              updatePastCycle(c.num, 'interest', Number(e.target.value))
                            }
                            className="w-24 px-gutter-xs py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-body-md text-light-on-surface text-right tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                          />
                        )}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-body-md text-light-on-surface text-right tabular-nums">
                        {formatINR(c.monthTotal)}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-label-lg text-light-primary text-right tabular-nums">
                        {formatINR(c.tillDate)}
                      </td>
                      <td className="py-gutter-md px-gutter-md">
                        {c.isCurrent ? (
                          <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-body-sm whitespace-nowrap">
                            {c.status}
                          </span>
                        ) : (
                          <select
                            aria-label={`Status for cycle ${c.num}`}
                            value={c.status}
                            onChange={(e) => updatePastCycle(c.num, 'status', e.target.value)}
                            className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                          >
                            <option value="Settled">Settled</option>
                            <option value="Settled (Start)">Settled (Start)</option>
                            <option value="Partial">Partial</option>
                            <option value="Adjusted">Adjusted</option>
                          </select>
                        )}
                      </td>
                      <td className="py-gutter-md px-gutter-lg text-right">
                        <button
                          type="button"
                          onClick={() => openMonthLedger(c.num)}
                          className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-body-sm hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                        >
                          Open Ledger
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* PAGE 3: Notices & User Passwords */}
        {adminPage === 'notices' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
            {/* Send Notice (Phone & Gmail) Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="Send notice on phone and gmail"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Send Notice (Phone &amp; Gmail)
                </h2>
                <span className="font-mono text-mono-sm text-light-primary">Broadcast</span>
              </div>

              <form onSubmit={handleSendNoticeSubmit} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">Send to</span>
                  <select
                    value={noticeRecipient}
                    onChange={(e) => setNoticeRecipient(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    <option value="all">All {totalMembers} Members (At Once)</option>
                    <option value="pending">Pending Members Only ({pendingCount})</option>
                    {activeCycleMembers.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.name} ({m.phone || 'No phone'})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-wrap items-center gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticeViaPhone}
                      onChange={(e) => setNoticeViaPhone(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-label text-body-sm text-light-on-surface">
                      Phone / SMS
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticeViaGmail}
                      onChange={(e) => setNoticeViaGmail(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-label text-body-sm text-light-on-surface">Gmail</span>
                  </label>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Notice message
                  </span>
                  <textarea
                    rows={3}
                    required
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-body text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    campaign
                  </span>
                  <span>Send Notice</span>
                </button>
              </form>

              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                {notices.slice(0, 3).map((n) => (
                  <div key={n.id} className="flex flex-col gap-gutter-xs">
                    <p className="font-label text-body-sm text-light-secondary">
                      Sent via {n.channels} to {n.targetLabel} ({n.sentAt})
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      "{n.message}"
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* User Password / PIN Control Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="User password and PIN control"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  User Password Control
                </h2>
                <span
                  className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm ${
                    pwdLocked
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-secondary-container text-light-on-secondary-container'
                  }`}
                >
                  {pwdLocked ? 'Locked' : 'Active'}
                </span>
              </div>

              <form onSubmit={handleSavePasswordSubmit} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Select user
                  </span>
                  <select
                    value={pwdMemberId}
                    onChange={(e) => setPwdMemberId(Number(e.target.value))}
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    {activeCycleMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.locked ? ' (Locked)' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Password / Security PIN
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={16}
                      value={pwdPin}
                      onChange={(e) => setPwdPin(e.target.value)}
                      className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setPwdPin(String(Math.floor(1000 + Math.random() * 9000)))}
                      className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-primary hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Auto PIN
                    </button>
                  </div>
                </label>

                <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwdLocked}
                    onChange={(e) => setPwdLocked(e.target.checked)}
                    className="rounded border-light-outline-variant text-light-error focus:ring-light-error"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Lock user login access
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    lock_reset
                  </span>
                  <span>Update Password</span>
                </button>
              </form>
            </section>
          </div>
        )}

        {/* PAGE 4: Loans & Money Rules */}
        {adminPage === 'loans' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
            {/* Admin Money Controls Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-primary rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="Admin money controls"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Admin Money Controls
                </h2>
                <span className="font-mono text-mono-sm text-light-primary">Live Edit</span>
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Share (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={rules.fixedShare}
                    onChange={(e) => updateRules({ fixedShare: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Int / 1k (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={rules.interestPer1000}
                    onChange={(e) => updateRules({ interestPer1000: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface-variant">
                    Start (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={rules.openingFee}
                    onChange={(e) => updateRules({ openingFee: Number(e.target.value) })}
                    className="w-full px-gutter-sm py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Edit rates above or click any Loan amount in the ledger to adjust money directly.
              </p>
            </section>

            {/* Live Interest & Payoff Calculator Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="Interest and payoff calculator"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Interest &amp; Payoff
                </h2>
                <span className="font-mono text-mono-sm text-light-secondary">
                  ₹{rules.interestPer1000} / ₹1,000
                </span>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Loan amount (₹)
                </span>
                <input
                  type="number"
                  step={500}
                  min={0}
                  value={calcLoanAmount}
                  onChange={(e) => setCalcLoanAmount(Number(e.target.value) || 0)}
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Fixed monthly share
                  </span>
                  <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                    {formatINR(rules.fixedShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Monthly interest ({((rules.interestPer1000 / 1000) * 100).toFixed(1).replace(/\.0$/, '')}%)
                  </span>
                  <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                    {formatINR(calcPreviewInterest)}
                  </span>
                </div>
                <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Monthly due (interest only)
                  </span>
                  <span className="font-title text-title-md text-light-primary tabular-nums">
                    {formatINR(calcPreviewDue)}
                  </span>
                </div>
                <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Full payoff next month
                  </span>
                  <span className="font-title text-title-md text-light-secondary tabular-nums">
                    {formatINR(calcPreviewPayoff)}
                  </span>
                </div>
              </div>
            </section>

            {/* Record New Loan Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="Record new loan"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">Record New Loan</h2>
                <span className="font-mono text-mono-sm text-light-secondary">Auto-calculates</span>
              </div>

              <form onSubmit={handleRecordLoanSubmit} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Select member
                  </span>
                  <select
                    required
                    value={loanMemberId}
                    onChange={(e) => setLoanMemberId(Number(e.target.value))}
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    {activeCycleMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.loan > 0 ? ` (Current: ${formatINR(m.loan)})` : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-body-sm text-light-on-surface">
                      Loan amount (₹)
                    </span>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      required
                      value={loanIssueAmount}
                      onChange={(e) => setLoanIssueAmount(Number(e.target.value) || 0)}
                      className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-body-sm text-light-on-surface">
                      Issue date
                    </span>
                    <input
                      type="date"
                      required
                      value={loanIssueDate}
                      onChange={(e) => setLoanIssueDate(e.target.value)}
                      className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-body-sm text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                </div>

                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  Adds {formatINR(loanIssuePreviewInt)}/mo interest ({formatINR(loanIssuePreviewDue)}
                  /mo total due with {formatINR(rules.fixedShare)} share).
                </p>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-secondary text-light-on-secondary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    request_quote
                  </span>
                  <span>Issue Loan</span>
                </button>
              </form>
            </section>

            {/* Add Member Card */}
            <section
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              aria-label="Add member"
            >
              <h2 className="font-title text-title-md text-light-on-surface">
                Add Member to Chitti
              </h2>

              <form onSubmit={handleAddMemberSubmit} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Member name
                  </span>
                  <input
                    ref={newMemberNameRef}
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Karthik Sharma"
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-body-sm text-light-on-surface">
                      Mobile (optional)
                    </span>
                    <input
                      type="tel"
                      value={newMemberPhone}
                      onChange={(e) => setNewMemberPhone(e.target.value)}
                      placeholder="+91 98480 11099"
                      className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-body-sm text-light-on-surface">
                      Gmail (optional)
                    </span>
                    <input
                      type="email"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="karthik@gmail.com"
                      className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-body-sm text-light-on-surface">
                    Loan taken (₹, optional)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={newMemberLoan}
                    onChange={(e) => setNewMemberLoan(Number(e.target.value) || 0)}
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {formatINR(rules.fixedShare)} fixed share is applied automatically.
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                  <span>Add Member</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      {/* Thumb-Friendly Bottom Navigation Bar (Mobile) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md py-gutter-xs grid grid-cols-4 gap-gutter-xs"
        aria-label="Admin mobile navigation"
      >
        <button
          type="button"
          onClick={() => setAdminPage('ledger')}
          className={`flex flex-col items-center justify-center py-gutter-xs rounded cursor-pointer ${
            adminPage === 'ledger' ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            groups
          </span>
          <span className="font-label text-body-sm">Ledger</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminPage('months')}
          className={`flex flex-col items-center justify-center py-gutter-xs rounded cursor-pointer ${
            adminPage === 'months' ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            calendar_month
          </span>
          <span className="font-label text-body-sm">Months</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminPage('notices')}
          className={`flex flex-col items-center justify-center py-gutter-xs rounded cursor-pointer ${
            adminPage === 'notices' ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            campaign
          </span>
          <span className="font-label text-body-sm">Notice</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminPage('loans')}
          className={`flex flex-col items-center justify-center py-gutter-xs rounded cursor-pointer ${
            adminPage === 'loans' ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            tune
          </span>
          <span className="font-label text-body-sm">Rules</span>
        </button>
      </nav>
    </div>
  );
};
