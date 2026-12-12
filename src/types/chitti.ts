export type AppView = 'login' | 'admin' | 'member' | 'otp' | 'payment';
export type AdminPage = 'ledger' | 'months' | 'notices' | 'loans';
export type PaymentMethodType = 'UPI' | 'Cash' | 'Bank';
export type LedgerFilter = 'all' | 'pending' | 'borrowers';
export type OtpChannel = 'SMS' | 'WhatsApp';
export type OtpStatus = 'Active' | 'Verified' | 'Expired';
export type SettlementType = 'monthly' | 'full';

export interface Member {
  id: number;
  name: string;
  phone: string;
  email: string;
  loan: number;
  paid: boolean;
  method: PaymentMethodType | '';
  loanNote?: string;
  closedCount?: number;
  pin: string;
  locked: boolean;
  aadhaarStatus: string;
  panStatus: string;
}

export interface CycleRecord {
  num: number;
  date: string;
  pool: number;
  interest: number;
  status: string;
}

export interface MoneyRules {
  openingFee: number;
  fixedShare: number;
  interestPer1000: number;
}

export interface OtpLogItem {
  id: number;
  name: string;
  purpose: string;
  mobile: string;
  channel: OtpChannel;
  status: OtpStatus;
  ttlSeconds: number;
  code: string;
}

export interface SentNotice {
  id: number;
  channels: string;
  targetLabel: string;
  message: string;
  sentAt: string;
}

export interface PaymentHistoryItem {
  id: number;
  memberId: number;
  memberName: string;
  date: string;
  title: string;
  subtitle: string;
  amount: number;
  method: PaymentMethodType;
  loanClosed?: boolean;
  refId?: string;
}

export interface PaymentLaunchState {
  memberId: number;
  mode: SettlementType;
  returnTo: 'admin' | 'member';
}

export interface UserSession {
  role: 'admin' | 'member';
  identifier: string;
  memberId: number;
  staySignedIn: boolean;
}
