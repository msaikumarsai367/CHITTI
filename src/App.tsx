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
    <ChittiProvider>
      <ChittiAppShell />
    </ChittiProvider>
  );
}
