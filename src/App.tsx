/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AdminPortalView } from './components/AdminPortalView';
import { LoginView } from './components/LoginView';
import { MemberHomeView } from './components/MemberHomeView';
import { OtpManagementView } from './components/OtpManagementView';
import { PaymentMethodView } from './components/PaymentMethodView';
import { ChittiProvider, useChitti } from './context/ChittiContext';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-gutter-xl">
          <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
            <h1 className="font-title text-title-md text-light-on-surface">
              Unable to load Chitti Pool Ledger
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('chitti_pool_ledger_state_v1');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg cursor-pointer"
            >
              Reset &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ChittiAppShell: React.FC = () => {
  const { view, toastMessage } = useChitti();

  return (
    <>
      {view === 'login' && <LoginView />}
      {view === 'admin' && <AdminPortalView />}
      {view === 'member' && <MemberHomeView />}
      {view === 'otp' && <OtpManagementView />}
      {view === 'payment' && <PaymentMethodView />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 left-4 md:left-auto z-50 bg-light-inverse-surface text-light-inverse-on-surface px-gutter-lg py-gutter-md rounded shadow-md flex items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-body-sm">{toastMessage}</span>
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <ChittiProvider>
        <ChittiAppShell />
      </ChittiProvider>
    </AppErrorBoundary>
  );
}
