import React, { useRef, useState } from 'react';
import { useChitti } from '../context/ChittiContext';
import { maskPhone } from '../data/initialData';
import type { OtpChannel } from '../types/chitti';

type OtpFilter = 'all' | 'Active' | 'Verified';

function formatTtl(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
}

export const OtpManagementView: React.FC = () => {
  const {
    setView,
    currentMembers,
    otpLogs,
    sendNewOtp,
    resendOtp,
    verifyOtp,
    showToast,
  } = useChitti();

  const [filter, setFilter] = useState<OtpFilter>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<number>(
    currentMembers[1]?.id || currentMembers[0]?.id || 1
  );
  const [purpose, setPurpose] = useState('Loan Approval (₹30 / ₹1,000)');
  const [channel, setChannel] = useState<OtpChannel>('SMS');
  const [verifyId, setVerifyId] = useState<number>(otpLogs[0]?.id || 1);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const filteredLogs = otpLogs.filter((r) => (filter === 'all' ? true : r.status === filter));
  const verifyTarget = otpLogs.find((r) => r.id === verifyId) || otpLogs[0];

  const handleSendNewOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const member = currentMembers.find((m) => m.id === selectedMemberId) || currentMembers[0];
    if (!member) return;
    const res = sendNewOtp(member.name, member.phone, purpose, channel);
    setVerifyId(res.id);
  };

  const handleSelectForVerify = (id: number) => {
    setVerifyId(id);
    const target = otpLogs.find((r) => r.id === id);
    if (target) {
      showToast(`Enter 6-digit OTP for ${target.name} (Test code: ${target.code})`);
      inputRefs.current[0]?.focus();
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = digits.join('');
    if (!verifyTarget) return;
    verifyOtp(verifyTarget.id, entered);
    setDigits(['', '', '', '', '', '']);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Contextual Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => setView('admin')}
            aria-label="Back to portal"
            className="inline-flex items-center justify-center w-9 h-9 bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant rounded transition-colors duration-state-change hover:bg-light-surface-container-high hover:text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div>
            <h1 className="font-title text-title-md text-light-on-surface">
              OTP Management &amp; Verification
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Chitti Admin Portal • Login, Loan &amp; 15th Payment OTPs
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full font-label text-body-sm whitespace-nowrap">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            verified_user
          </span>
          <span>SMS &amp; WhatsApp Ready</span>
        </span>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md md:p-gutter-xl pt-gutter-md pb-24 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-gutter-xl items-start">
        {/* Left: OTP Requests & Audit Log */}
        <section
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col"
          aria-label="OTP delivery log"
        >
          <div className="p-gutter-lg border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Active &amp; Recent OTPs
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Track 6-digit verification codes sent for member logins, loan issues, and 15/12
                settlements.
              </p>
            </div>

            <div className="flex items-center gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant">
              {(['all', 'Active', 'Verified'] as OtpFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-body-sm transition-colors cursor-pointer whitespace-nowrap capitalize ${
                    filter === f
                      ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="py-gutter-md px-gutter-lg font-label text-body-sm text-light-on-surface-variant">
                    Member &amp; Purpose
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                    Mobile
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                    Channel
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface-variant">
                    Status
                  </th>
                  <th className="py-gutter-md px-gutter-lg font-label text-body-sm text-light-on-surface-variant text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredLogs.map((r) => {
                  const badgeClass =
                    r.status === 'Active'
                      ? 'bg-light-primary text-light-on-primary'
                      : r.status === 'Expired'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-secondary-container text-light-on-secondary-container';

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <td className="py-gutter-md px-gutter-lg">
                        <div>
                          <p className="font-label text-body-md text-light-on-surface">{r.name}</p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {r.purpose}
                          </p>
                        </div>
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {r.mobile}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-label text-body-sm text-light-on-surface">
                        {r.channel}
                      </td>
                      <td className="py-gutter-md px-gutter-md">
                        <span
                          className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm whitespace-nowrap ${badgeClass}`}
                        >
                          {r.status === 'Active'
                            ? `Active (${formatTtl(r.ttlSeconds)})`
                            : r.status}
                        </span>
                      </td>
                      <td className="py-gutter-md px-gutter-lg text-right">
                        {r.status === 'Active' ? (
                          <div className="inline-flex items-center gap-gutter-xs">
                            <button
                              type="button"
                              onClick={() => handleSelectForVerify(r.id)}
                              className="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-body-sm hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => resendOtp(r.id)}
                              className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant text-light-on-surface-variant font-label text-body-sm hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                            >
                              Resend
                            </button>
                          </div>
                        ) : r.status === 'Expired' ? (
                          <button
                            type="button"
                            onClick={() => resendOtp(r.id)}
                            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant text-light-primary font-label text-body-sm hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                          >
                            Resend
                          </button>
                        ) : (
                          <span className="font-mono text-body-sm text-light-on-surface-variant">
                            Done
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Sidebar: Issue OTP & Verify 6-Digit Code */}
        <aside className="flex flex-col gap-gutter-lg">
          {/* Send New OTP Card */}
          <section
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
            aria-label="Send new OTP"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">Send New OTP</h2>
              <span className="font-mono text-mono-sm text-light-secondary">5 min TTL</span>
            </div>

            <form onSubmit={handleSendNewOtp} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-body-sm text-light-on-surface">Select Member</span>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(Number(e.target.value))}
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  {currentMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({maskPhone(m.phone)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-body-sm text-light-on-surface">
                  Verification Purpose
                </span>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="Loan Approval (₹30 / ₹1,000)">Loan Approval (₹30 / ₹1,000)</option>
                  <option value="15/12 Payment Confirmation">15/12 Payment Confirmation</option>
                  <option value="Portal Login Verification">Portal Login Verification</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant">
                {(['SMS', 'WhatsApp'] as OtpChannel[]).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-body-sm cursor-pointer transition-colors ${
                      channel === ch
                        ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  send
                </span>
                <span>Generate &amp; Send OTP</span>
              </button>
            </form>
          </section>

          {/* Verify 6-Digit OTP Card */}
          <section
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
            aria-label="Verify 6-digit OTP"
          >
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                Verify 6-Digit Code
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {verifyTarget
                  ? `Verifying for ${verifyTarget.name} (${verifyTarget.purpose})`
                  : 'Select an active OTP to verify'}
              </p>
            </div>

            <form onSubmit={handleVerifySubmit} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-6 gap-gutter-xs">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    maxLength={1}
                    inputMode="numeric"
                    required
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="w-full py-gutter-sm text-center bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-title-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                ))}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-secondary text-light-on-secondary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  check_circle
                </span>
                <span>Verify OTP</span>
              </button>
            </form>
          </section>
        </aside>
      </main>
    </div>
  );
};
