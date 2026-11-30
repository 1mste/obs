export type EmployeeProfile = 'OPERADOR_N1' | 'OPERADOR_N2' | 'ADMIN'

export interface VerifyCredentialRequest {
  username: string
  password: string
}

export interface VerifyCredentialResponse {
  profile: EmployeeProfile
}

export interface VisitorInput {
  name: string
  company: string
}

export interface VisitorBatchCreate {
  username: string
  password: string
  visitors: VisitorInput[]
  date_start: string
  date_end: string
}

export interface Visitor {
  id: string
  name: string
  company: string
}

export interface ClaimedVoucher {
  code: string
  claimed_at: string
}

export interface VoucherConsultResponse {
  visitor_id: string
  date_start: string
  date_end: string
  max_vouchers: number | null
  used_slots: number
  remaining_slots: number | null
  claimed_vouchers: ClaimedVoucher[]
}

export interface VoucherClaimResponse {
  code: string
  duration_minutes: number
}

export interface Page<T> {
  items: T[]
  total: number
  offset: number
  limit: number
  pages: number
}

export interface Employee {
  id: string
  name: string
  company: string
  email: string | null
  username: string
  profile: EmployeeProfile
  is_active: boolean
  created_in: string
}

export interface EmployeeCreate {
  name: string
  company: string
  email?: string | null
  username: string
  password: string
  profile: EmployeeProfile
  is_active: boolean
}

export interface EmployeeUpdate {
  name?: string
  company?: string
  email?: string | null
  password?: string
  profile?: EmployeeProfile
  is_active?: boolean
}

export interface VisitorFull {
  id: string
  name: string
  company: string
  email: string | null
  registration_batch_id: string
  requested_days: number
  required_minutes: number
  date_start: string
  date_end: string
  max_vouchers: number | null
  created_by_id: string
  created_in: string
}

export interface VisitorUpdate {
  name?: string
  company?: string
  email?: string | null
  date_start?: string
  date_end?: string
  max_vouchers?: number | null
}

export type VoucherStatus = 'AVAILABLE' | 'RESERVED' | 'EXPIRED'

export interface Voucher {
  id: string
  roll_id: number
  code: string
  duration_minutes: number
  status: VoucherStatus
  visitor_id: string | null
  reserved_in: string | null
  created_in: string
}

export interface VoucherUpdate {
  roll_id?: number
  code?: string
  duration_minutes?: number
  status?: VoucherStatus
  visitor_id?: string | null
}

export interface VoucherImportResult {
  created: number
  duplicate_codes: string[]
  malformed_rows: { line: number; row: Record<string, string>; reason?: string }[]
}

export interface VoucherClaim {
  id: string
  visitor_id: string
  voucher_id: string
  claimed_at: string
}

export interface LogEntry {
  id: string
  name: string
  company: string
  user_type: 'VISITOR' | 'EMPLOYEE'
  action:
    | 'REGISTER'
    | 'CLAIM'
    | 'LOGIN'
    | 'VERIFY_CREDENTIAL_FAILED'
    | 'ADMIN_UPDATE'
    | 'ADMIN_DELETE'
  voucher_id: string | null
  created_in: string
}
