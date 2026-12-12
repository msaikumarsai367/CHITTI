import React, { useEffect, useState } from 'react';
import { useChitti } from '../context/ChittiContext';
import { formatINR } from '../data/initialData';

function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

export const MemberHomeView: React.FC = () => {
  const {
    currentMembers,
    activeMemberId,
    setActiveMemberId,
    rules,
    calcInterest,
    getCyclePriorTotal,
    memberReminderOn,
    setMemberReminderOn,
    updateMemberProfile,
    updateMemberDoc,
    paymentHistory,
    openPaymentFlow,
    logout,
  } = useChitti();

  const member =
    currentMembers.find((m) => m.id === activeMemberId) || currentMembers[1] || currentMembers[0];

  const [phone, setPhone] = useState(member.phone);
  const [gmail, setGmail] = useState(member.email);
  const [profileStatusText, setProfileStatusText] = useState(
    'Admin notices are sent to this mobile number & Gmail.'
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setPhone(member.phone);
    setGmail(member.email);
    setProfileStatusText('Admin notices are sent to this mobile number & Gmail.');
  }, [member.id, member.phone, member.email]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = now.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  const clockStr = `${pad2(h12)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} ${ampm}`;
  const dateLongStr = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const dateShortStr = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Countdown to 15th
  let targetYear = now.getFullYear();
  let targetMonth = now.getMonth();
  if (member.paid || now.getDate() > 15) {
    targetMonth += 1;
    if (targetMonth > 11) {
      targetMonth = 0;
      targetYear += 1;
    }
  }
  const dueTarget = new Date(targetYear, targetMonth, 15, 23, 59, 59);
  const diffSec = Math.max(0, Math.floor((dueTarget.getTime() - now.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hrs = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const countdownStr = `${pad2(days)}d : ${pad2(hrs)}h : ${pad2(mins)}m : ${pad2(secs)}s`;
  const targetDateStr = `15/${pad2(targetMonth + 1)}/${targetYear}`;

  const interest = calcInterest(member.loan);
  const totalDue = rules.fixedShare + interest;
  const fullPayoff = member.loan + totalDue;
  const myTotalSavings = rules.openingFee + 19 * rules.fixedShare + (member.paid ? rules.fixedShare : 0);

  // Pool totals
  const priorTotal = getCyclePriorTotal(21);
  const currentCyclePaidShares = currentMembers.filter((m) => m.paid).length * rules.fixedShare;
  const currentCyclePaidInterest = currentMembers
    .filter((m) => m.paid)
    .reduce((sum, m) => sum + calcInterest(m.loan), 0);
  const currentMonthCollected = currentCyclePaidShares + currentCyclePaidInterest;
  const totalChittiMoney = priorTotal + currentMonthCollected;

  const expectedMonthlyShares = currentMembers.length * rules.fixedShare;
  const expectedMonthlyInterest = currentMembers.reduce((sum, m) => sum + calcInterest(m.loan), 0);
  const monthlyChittiMoney = expectedMonthlyShares + expectedMonthlyInterest;

  const memberPayments = paymentHistory.filter(
    (p) => p.memberId === member.id || p.memberName === member.name
  );
  const fallbackHistoricalPayments = [
    {
      id: 901,
      title: '15/11/2026 — Monthly Share & Interest',
      subtitle: 'Paid via UPI',
      amount: totalDue,
    },
    {
      id: 902,
      title: '15/10/2026 — Monthly Share & Interest',
      subtitle: 'Paid via UPI',
      amount: totalDue,
    },
    {
      id: 903,
      title: '15/09/2026 — Monthly Share & Interest',
      subtitle: 'Paid via Cash',
      amount: totalDue,
    },
    {
      id: 904,
      title: '15/04/2025 — Opening Chitti Fee',
      subtitle: 'Group start payment',
      amount: rules.openingFee,
    },
  ];

  const displayedPayments =
    memberPayments.length > 0
      ? memberPayments.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: p.subtitle,
          amount: p.amount,
        }))
      : fallbackHistoricalPayments;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateMemberProfile(member.id, phone.trim(), gmail.trim());
    setProfileStatusText(`Saved ${phone.trim()} & ${gmail.trim()} for admin notices.`);
  };

  const handleDocUpload = (docType: 'aadhaar' | 'pan', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateMemberDoc(member.id, docType, file.name);
    setProfileStatusText(
      `${docType === 'aadhaar' ? 'Aadhaar Card' : 'PAN / Chitti Agreement'} updated (${file.name}).`
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean Member Header (Desktop + Compact Mobile) */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <div className="w-8 h-8 md:w-9 md:h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px] md:text-[20px]" aria-hidden="true">
              account_balance_wallet
            </span>
          </div>
          <div className="min-w-0">
            <h1 className="font-title text-title-md text-light-on-surface truncate">
              <span className="hidden md:inline">My Chitti Passbook</span>
              <span className="md:hidden">My Chitti</span>
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
              Started 15/04/2025 • {currentMembers.length} Members
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs md:gap-gutter-md shrink-0">
          <label className="inline-flex items-center gap-gutter-sm">
            <span className="hidden md:inline font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
              Viewing as
            </span>
            <select
              aria-label="Viewing as member"
              value={member.id}
              onChange={(e) => setActiveMemberId(Number(e.target.value))}
              className="max-w-[145px] md:max-w-none px-gutter-sm md:px-gutter-md py-gutter-xs bg-light-surface-container-low border border-light-outline-variant rounded-full md:rounded font-label text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              {currentMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.loan > 0 ? ` (${formatINR(m.loan)} Loan)` : m.paid ? ' (No Loan • Paid)' : ' (No Loan • Pending)'}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full md:rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface-variant hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
          >
            <span className="hidden md:inline">Sign Out</span>
            <span className="material-symbols-outlined text-[18px] md:hidden" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </header>

      {/* Main Centered Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:p-gutter-xl pt-gutter-md pb-24 flex flex-col gap-gutter-md md:gap-gutter-xl">
        {/* 0. Big Time & Monthly Payment Reminder */}
        <section
          id="sec-home"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm md:gap-gutter-lg"
          aria-label="Current time and monthly reminder"
        >
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between md:justify-start gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs font-label text-body-sm text-light-on-surface-variant uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                  schedule
                </span>
                <span>Current Time</span>
              </span>
              <span className="md:hidden font-body text-body-sm text-light-on-surface-variant">
                {dateShortStr}
              </span>
            </div>
            <p className="font-mono font-bold text-3xl sm:text-5xl tracking-tight text-light-on-surface tabular-nums">
              {clockStr}
            </p>
            <p className="hidden md:block font-body text-body-md text-light-on-surface-variant">
              {dateLongStr}
            </p>
          </div>

          <div className="flex flex-col md:items-end gap-gutter-sm border-t md:border-t-0 md:border-l border-light-outline-variant pt-gutter-sm md:pt-0 md:pl-gutter-xl">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[20px] text-light-error" aria-hidden="true">
                notifications_active
              </span>
              <span className="font-title text-title-md text-light-on-surface">
                15th Chitti Payment Reminder
              </span>
            </div>
            <p className="font-mono font-semibold text-title-md sm:text-3xl text-light-primary tabular-nums">
              {countdownStr}
            </p>
            <div className="flex flex-wrap items-center justify-between md:justify-end gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {member.paid
                  ? `Paid this month • Next due ${targetDateStr}`
                  : `Time left before ${targetDateStr}`}
              </span>
              <button
                type="button"
                onClick={() => setMemberReminderOn(!memberReminderOn)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-body-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                  memberReminderOn
                    ? 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-container-high'
                    : 'bg-light-surface-container-high text-light-on-surface-variant hover:bg-light-surface-container-highest'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {memberReminderOn ? 'alarm_on' : 'alarm_off'}
                </span>
                <span>{memberReminderOn ? 'Reminder On (9:00 AM)' : 'Reminder Paused'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 1. Hero Action Card: What to Pay This Month */}
        <section
          className="bg-light-surface-container-lowest border border-light-primary rounded-md p-gutter-md md:p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md md:gap-gutter-xl"
          aria-label="This month payment due"
        >
          <div className="flex flex-col gap-gutter-xs md:gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-body-sm ${
                  member.paid
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-light-error-container text-light-on-error-container'
                }`}
              >
                {member.paid ? 'Paid for 15/12/2026' : 'Due on 15/12/2026'}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {member.paid ? `Settled via ${member.method || 'UPI'}` : `${days} days left`}
              </span>
            </div>
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {formatINR(totalDue)}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {member.loan > 0
                ? `${formatINR(rules.fixedShare)} Monthly Share + ${formatINR(interest)} Loan Interest`
                : `${formatINR(rules.fixedShare)} Monthly Share (No active loan)`}
            </p>
          </div>

          {!member.paid && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
              <button
                type="button"
                onClick={() => openPaymentFlow(member.id, 'monthly', 'member')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  payments
                </span>
                <span>Pay {formatINR(totalDue)} Now</span>
              </button>
              {member.loan > 0 && (
                <button
                  type="button"
                  onClick={() => openPaymentFlow(member.id, 'full', 'member')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-secondary text-light-on-secondary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    task_alt
                  </span>
                  <span>Pay Full {formatINR(fullPayoff)} (Loan + Int.)</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* 2 & 2b. Summary Cards (Desktop 3-col / Mobile 2-col compact) */}
        <section className="hidden md:grid grid-cols-3 gap-gutter-lg items-stretch" aria-label="Simple summary">
          <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                My Total Savings
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                savings
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {formatINR(myTotalSavings)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {formatINR(rules.openingFee)} start + {member.paid ? '20' : '19'} months × {formatINR(rules.fixedShare)}
            </p>
          </article>

          <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                My Active Loan
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                request_quote
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {formatINR(member.loan)}
            </p>
            <p className="font-body text-body-sm text-light-secondary tabular-nums">
              {member.loan > 0 ? `Full payoff: ${formatINR(fullPayoff)} (with share)` : 'No loan balance'}
            </p>
          </article>

          <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Monthly Reminder
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                notifications_active
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface">15th</p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Fixed {formatINR(rules.fixedShare)} + ₹{rules.interestPer1000}/₹1k interest
            </p>
          </article>
        </section>

        <section
          className="hidden md:grid grid-cols-3 gap-gutter-lg items-stretch"
          aria-label="Chitti total money, monthly money, and interest"
        >
          <article className="h-full bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Total Chitti Money
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                account_balance
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {formatINR(totalChittiMoney)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {currentMembers.length} members • {formatINR(priorTotal)} prior + {formatINR(currentMonthCollected)} now
            </p>
          </article>

          <article className="h-full bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Monthly Chitti Money
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                calendar_month
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {formatINR(monthlyChittiMoney)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {formatINR(expectedMonthlyShares)} shares + {formatINR(expectedMonthlyInterest)} group interest
            </p>
          </article>

          <article className="h-full bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                My Monthly Interest
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                percent
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {formatINR(interest)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {member.loan > 0
                ? `₹${rules.interestPer1000} / ₹1,000 on ${formatINR(member.loan)} loan`
                : `No active loan • ₹${rules.interestPer1000} / ₹1,000 rate`}
            </p>
          </article>
        </section>

        {/* Compact Mobile 2-Column Summary Grid */}
        <section
          className="grid grid-cols-2 md:hidden gap-gutter-sm"
          aria-label="Personal and group money summary"
        >
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-body text-body-sm text-light-on-surface-variant">My Savings</span>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatINR(myTotalSavings)}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {member.paid ? '20' : '19'} mo + {formatINR(rules.openingFee)}
            </span>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-body text-body-sm text-light-on-surface-variant">My Loan</span>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatINR(member.loan)}
            </p>
            <span className="font-body text-body-sm text-light-secondary tabular-nums">
              {member.loan > 0 ? `Payoff ${formatINR(fullPayoff)}` : 'No loan'}
            </span>
          </article>

          <article className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-body text-body-sm text-light-on-surface-variant">Total Chitti</span>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatINR(totalChittiMoney)}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {currentMembers.length} members
            </span>
          </article>

          <article className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-body text-body-sm text-light-on-surface-variant">Monthly Pool</span>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatINR(monthlyChittiMoney)}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {formatINR(expectedMonthlyShares)} + {formatINR(expectedMonthlyInterest)}
            </span>
          </article>

          <article className="col-span-2 bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                My Monthly Interest (₹{rules.interestPer1000} / ₹1,000)
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {member.loan > 0
                  ? `${((rules.interestPer1000 / 1000) * 100).toFixed(0)}% on ${formatINR(member.loan)} active loan`
                  : 'No active loan'}
              </p>
            </div>
            <p className="font-headline text-headline-md text-light-primary tabular-nums">
              {formatINR(interest)}
            </p>
          </article>
        </section>

        {/* 3. My Profile & KYC Documents */}
        <section
          id="sec-profile"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md"
          aria-label="My profile and documents"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                My Profile &amp; Documents
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Keep your mobile number, Gmail, and KYC documents updated for Chitti notices.
              </p>
            </div>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-body-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                verified_user
              </span>
              <span>KYC Verified</span>
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-body-sm text-light-on-surface">Mobile Number</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-body-sm text-light-on-surface">Gmail Address</span>
              <input
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
              <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-light-primary shrink-0" aria-hidden="true">
                    badge
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-body-md text-light-on-surface">Aadhaar Card</p>
                    <p className="font-body text-body-sm text-light-secondary truncate">
                      {member.aadhaarStatus}
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface hover:bg-light-surface-container-high shrink-0">
                  <span>Upload</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => handleDocUpload('aadhaar', e)}
                  />
                </label>
              </div>

              <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-light-primary shrink-0" aria-hidden="true">
                    description
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-body-md text-light-on-surface">
                      PAN / Chitti Agreement
                    </p>
                    <p className="font-body text-body-sm text-light-secondary truncate">
                      {member.panStatus}
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface hover:bg-light-surface-container-high shrink-0">
                  <span>Upload</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => handleDocUpload('pan', e)}
                  />
                </label>
              </div>
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {profileStatusText}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-xs bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  save
                </span>
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        </section>

        {/* 4. Simple Recent Payments List */}
        <section
          id="sec-history"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col"
          aria-label="My recent payments"
        >
          <div className="p-gutter-md md:p-gutter-lg border-b border-light-outline-variant flex items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                My Recent Payments
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {member.paid
                  ? 'All monthly payments are settled through 15/12/2026.'
                  : 'All your past monthly payments are settled till 15/11/2026.'}
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-secondary whitespace-nowrap">
              {member.paid ? '21 PAID' : '20 PAID'}
            </span>
          </div>

          <div className="divide-y divide-light-outline-variant">
            {displayedPayments.map((item) => (
              <div
                key={item.id}
                className="px-gutter-md md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
              >
                <div>
                  <p className="font-label text-body-md text-light-on-surface">{item.title}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {item.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-gutter-md shrink-0">
                  <span className="font-mono text-label-lg text-light-on-surface tabular-nums">
                    {formatINR(item.amount)}
                  </span>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-body-sm">
                    Paid
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Thumb-Friendly Bottom Navigation Bar (Mobile) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md py-gutter-xs grid grid-cols-4 gap-gutter-xs"
        aria-label="Mobile navigation"
      >
        <a
          href="#sec-home"
          className="flex flex-col items-center justify-center py-gutter-xs rounded text-light-primary"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            home
          </span>
          <span className="font-label text-body-sm">Home</span>
        </a>
        <button
          type="button"
          onClick={() => openPaymentFlow(member.id, 'monthly', 'member')}
          className="flex flex-col items-center justify-center py-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            payments
          </span>
          <span className="font-label text-body-sm">Pay</span>
        </button>
        <a
          href="#sec-profile"
          className="flex flex-col items-center justify-center py-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            person
          </span>
          <span className="font-label text-body-sm">Profile</span>
        </a>
        <a
          href="#sec-history"
          className="flex flex-col items-center justify-center py-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            receipt_long
          </span>
          <span className="font-label text-body-sm">History</span>
        </a>
      </nav>
    </div>
  );
};
