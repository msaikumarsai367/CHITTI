import React, { useMemo, useState } from 'react';
import { useChitti } from '../context/ChittiContext';
import { formatINR } from '../data/initialData';
import type { PaymentMethodType, SettlementType } from '../types/chitti';

function buildQrMatrix(upiId: string): boolean[][] {
  const size = 21;
  let seed = 0;
  for (let s = 0; s < upiId.length; s++) {
    seed = ((seed * 31) + upiId.charCodeAt(s)) >>> 0;
  }

  const isFinder = (r: number, c: number, fr: number, fc: number): boolean | null => {
    const dr = r - fr;
    const dc = c - fc;
    if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
    return false;
  };

  const matrix: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      const f1 = isFinder(r, c, 0, 0);
      const f2 = isFinder(r, c, 0, size - 7);
      const f3 = isFinder(r, c, size - 7, 0);
      let filled = false;
      if (f1 !== null) filled = f1;
      else if (f2 !== null) filled = f2;
      else if (f3 !== null) filled = f3;
      else if (
        (r === 7 && c < 8) ||
        (c === 7 && r < 8) ||
        (r === 7 && c >= size - 8) ||
        (c === size - 8 && r < 8) ||
        (r === size - 8 && c < 8) ||
        (c === 7 && r >= size - 8)
      ) {
        filled = false;
      } else if (r === 6 || c === 6) {
        filled = (r + c) % 2 === 0;
      } else {
        const h = ((r * 37 + c * 17 + seed) ^ (seed >>> ((r + c) % 16))) >>> 0;
        filled = h % 5 < 2;
      }
      row.push(filled);
    }
    matrix.push(row);
  }
  return matrix;
}

export const PaymentMethodView: React.FC = () => {
  const {
    setView,
    currentMembers,
    rules,
    calcInterest,
    upiId,
    updateUpiId,
    customQrImg,
    setCustomQrImg,
    paymentLaunch,
    confirmPayment,
    showToast,
  } = useChitti();

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('UPI');
  const [selectedMemberId, setSelectedMemberId] = useState<number>(paymentLaunch.memberId);
  const [settlementType, setSettlementType] = useState<SettlementType>(paymentLaunch.mode);
  const [upiInput, setUpiInput] = useState<string>(upiId);
  const [paymentRef, setPaymentRef] = useState<string>('');

  const selectedMember =
    currentMembers.find((m) => m.id === selectedMemberId) || currentMembers[1] || currentMembers[0];

  const interest = calcInterest(selectedMember.loan);
  const hasLoan = selectedMember.loan > 0;
  const effectiveSettlement: SettlementType = hasLoan ? settlementType : 'monthly';
  const totalPayable =
    rules.fixedShare + interest + (effectiveSettlement === 'full' ? selectedMember.loan : 0);

  const qrMatrix = useMemo(() => buildQrMatrix(upiId), [upiId]);

  const handleSaveUpiId = () => {
    updateUpiId(upiInput);
  };

  const handleCopyUpi = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(upiId).catch(() => {});
    }
    showToast(`Copied UPI ID: ${upiId}`);
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (typeof evt.target?.result === 'string') {
        setCustomQrImg(evt.target.result);
        showToast('Custom QR code uploaded');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearCustomQr = () => {
    setCustomQrImg(null);
    showToast('Reverted to UPI ID QR');
  };

  const handleLaunchUpiApp = (appName: string) => {
    const sampleUtr = String(Math.floor(400000000000 + Math.random() * 599999999999));
    setPaymentRef(sampleUtr);
    showToast(`${appName} → ${upiId} (UTR ${sampleUtr}) — click Confirm to sync`);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    confirmPayment({
      memberId: selectedMember.id,
      method: selectedMethod,
      settlementType: effectiveSettlement,
      refId: paymentRef.trim() || undefined,
    });
    setPaymentRef('');
  };

  const refLabel =
    selectedMethod === 'UPI'
      ? 'UPI Reference / UTR (optional)'
      : selectedMethod === 'Cash'
        ? 'Receipt Note (optional)'
        : 'IMPS / NEFT Reference (optional)';

  const refPlaceholder =
    selectedMethod === 'UPI'
      ? 'e.g. 634918274512'
      : selectedMethod === 'Cash'
        ? 'e.g. Collected at 15/12 meeting'
        : 'e.g. SBIN263491827';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Contextual Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => setView(paymentLaunch.returnTo)}
            aria-label="Back to ledger"
            className="inline-flex items-center justify-center w-9 h-9 bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant rounded transition-colors duration-state-change hover:bg-light-surface-container-high hover:text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div>
            <h1 className="font-title text-title-md text-light-on-surface">
              Select Payment Method
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {paymentLaunch.returnTo === 'member'
                ? 'My Chitti Passbook • 15/12/2026 Collection'
                : 'Chitti Admin Portal • 15/12/2026 Collection'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full font-label text-body-sm whitespace-nowrap">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            event
          </span>
          <span>Due 15/12/2026</span>
        </span>
      </header>

      {/* Main Two-Column Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md md:p-gutter-xl pt-gutter-md pb-24 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-gutter-xl items-start">
        {/* Left: Payment Method Options & Details */}
        <section
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg"
          aria-label="Choose payment method"
        >
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Choose Payment Mode
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Select how the member is paying this month&apos;s share, interest, or full loan payoff.
            </p>
          </div>

          {/* Method Cards */}
          <div className="flex flex-col gap-gutter-md" role="radiogroup" aria-label="Payment method options">
            {(
              [
                {
                  id: 'UPI' as PaymentMethodType,
                  icon: 'qr_code_2',
                  title: 'UPI (GPay / PhonePe / Paytm)',
                  desc: 'Instant transfer to admin UPI ID with UTR tracking',
                },
                {
                  id: 'Cash' as PaymentMethodType,
                  icon: 'payments',
                  title: 'Cash (Hand-to-Hand)',
                  desc: 'Direct cash collected by Ramesh Kumar (Admin)',
                },
                {
                  id: 'Bank' as PaymentMethodType,
                  icon: 'account_balance',
                  title: 'Bank Transfer (IMPS / NEFT)',
                  desc: 'Direct deposit to Chitti pool bank account',
                },
              ] as const
            ).map((opt) => {
              const active = selectedMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedMethod(opt.id)}
                  className={`w-full text-left p-gutter-lg rounded-md flex items-center justify-between gap-gutter-md transition-colors duration-state-change cursor-pointer ${
                    active
                      ? 'border-2 border-light-primary bg-light-surface-container-low'
                      : 'border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <div
                      className={`w-10 h-10 rounded flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {opt.icon}
                      </span>
                    </div>
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{opt.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {opt.desc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      active ? 'text-light-primary' : 'text-light-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {active ? 'radio_button_checked' : 'radio_button_unchecked'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Method-Specific Details Form */}
          <form
            onSubmit={handleConfirm}
            className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md"
          >
            {/* UPI Details */}
            {selectedMethod === 'UPI' && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 sm:grid-cols-[148px_1fr] gap-gutter-md items-center">
                  {/* QR Place */}
                  <div className="flex flex-col items-center gap-gutter-xs">
                    <div className="w-36 h-36 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xs flex items-center justify-center overflow-hidden">
                      {customQrImg ? (
                        <img
                          src={customQrImg}
                          alt="Uploaded UPI QR code"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <svg
                          viewBox="0 0 21 21"
                          className="w-full h-full"
                          shapeRendering="crispEdges"
                          role="img"
                          aria-label={`QR code for ${upiId}`}
                        >
                          <rect width="21" height="21" fill="#FFFFFF" />
                          {qrMatrix.map((row, r) =>
                            row.map((filled, c) =>
                              filled ? (
                                <rect
                                  key={`${r}-${c}`}
                                  x={c}
                                  y={r}
                                  width={1}
                                  height={1}
                                  fill="#0F172A"
                                />
                              ) : null
                            )
                          )}
                        </svg>
                      )}
                    </div>
                    <div className="flex items-center gap-gutter-xs">
                      <label className="cursor-pointer inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-primary hover:bg-light-surface-container-high">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          upload
                        </span>
                        <span>Upload QR</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrUpload}
                          className="sr-only"
                        />
                      </label>
                      {customQrImg && (
                        <button
                          type="button"
                          onClick={handleClearCustomQr}
                          className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface-variant hover:bg-light-surface-container-high cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* UPI ID & Verified Name */}
                  <div className="flex flex-col gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-body-sm text-light-on-surface">
                        My UPI ID
                      </span>
                      <div className="flex items-center gap-gutter-xs">
                        <input
                          type="text"
                          value={upiInput}
                          onChange={(e) => setUpiInput(e.target.value)}
                          placeholder="yourname@okicici"
                          className="flex-1 min-w-0 px-gutter-sm py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                        />
                        <button
                          type="button"
                          onClick={handleSaveUpiId}
                          className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-body-sm hover:bg-light-primary-container cursor-pointer shrink-0"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          aria-label="Copy UPI ID"
                          title="Copy UPI ID"
                          className="p-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-on-surface cursor-pointer shrink-0"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            content_copy
                          </span>
                        </button>
                      </div>
                    </label>

                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Active UPI ID
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface">{upiId}</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Verified Name
                      </span>
                      <span className="font-label text-body-sm text-light-secondary">
                        Ramesh Kumar (Admin)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-wrap items-center gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant mr-auto">
                    Pay with app:
                  </span>
                  {['GPay', 'PhonePe', 'Paytm'].map((appName) => (
                    <button
                      key={appName}
                      type="button"
                      onClick={() => handleLaunchUpiApp(appName)}
                      className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest font-label text-body-sm text-light-on-surface hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                    >
                      {appName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Cash Details */}
            {selectedMethod === 'Cash' && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Collected By
                  </span>
                  <span className="font-label text-body-sm text-light-on-surface">
                    Ramesh Kumar (Admin)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Receipt Date
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface">15/12/2026</span>
                </div>
              </div>
            )}

            {/* Bank Details */}
            {selectedMethod === 'Bank' && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Account Number
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface">
                    391048210045 (SBI)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    IFSC Code
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface">SBIN0004120</span>
                </div>
              </div>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">{refLabel}</span>
              <input
                type="text"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder={refPlaceholder}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span>
                Confirm {formatINR(totalPayable)} via {selectedMethod}
              </span>
            </button>
          </form>
        </section>

        {/* Right: Payment Summary Card */}
        <aside
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
          aria-label="Payment summary"
        >
          <h2 className="font-title text-title-md text-light-on-surface">Payment Summary</h2>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-body-sm text-light-on-surface">Pending Member</span>
            <select
              value={selectedMember.id}
              onChange={(e) => {
                setSelectedMemberId(Number(e.target.value));
                setSettlementType('monthly');
              }}
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              {currentMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.loan > 0 ? `Loan: ${formatINR(m.loan)}` : 'No Loan'})
                  {m.paid ? ' • Paid' : ''}
                </option>
              ))}
            </select>
          </label>

          {/* Settlement Type Toggle */}
          {hasLoan && (
            <div className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container p-gutter-xs rounded-full border border-light-outline-variant">
              <button
                type="button"
                onClick={() => setSettlementType('monthly')}
                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveSettlement === 'monthly'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Monthly Due
              </button>
              <button
                type="button"
                onClick={() => setSettlementType('full')}
                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-body-sm transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveSettlement === 'full'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Close Loan
              </button>
            </div>
          )}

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
                Interest (₹{rules.interestPer1000} / ₹1,000)
              </span>
              <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                {formatINR(interest)}
              </span>
            </div>
            {effectiveSettlement === 'full' && (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Loan principal payoff
                </span>
                <span className="font-mono text-body-md text-light-secondary tabular-nums">
                  {formatINR(selectedMember.loan)}
                </span>
              </div>
            )}
            <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-lg text-light-on-surface">Total Payable</span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {formatINR(totalPayable)}
              </span>
            </div>
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant">
            Fixed rule: {formatINR(rules.fixedShare)} share + ₹{rules.interestPer1000} per ₹1,000
            monthly interest on open principal.
          </p>

          {selectedMember.paid && (
            <div className="p-gutter-sm rounded bg-light-secondary-container text-light-on-secondary-container font-label text-body-sm flex items-center justify-between gap-gutter-sm">
              <span>Settled for 15/12 via {selectedMember.method || 'UPI'}</span>
              <button
                type="button"
                onClick={() => setView(paymentLaunch.returnTo)}
                className="underline cursor-pointer whitespace-nowrap"
              >
                Return
              </button>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
