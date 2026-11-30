import { api } from './client'
import type {
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  LogEntry,
  Page,
  VisitorFull,
  VisitorUpdate,
  Voucher,
  VoucherClaim,
  VoucherImportResult,
  VoucherUpdate,
} from '@/types'

export interface ListParams {
  offset?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

function qs(params: object): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const adminApi = {
  listEmployees: (p: ListParams = {}) =>
    api.get<Page<Employee>>(`/employees${qs(p)}`),
  createEmployee: (data: EmployeeCreate) =>
    api.post<Employee>('/employees', data),
  updateEmployee: (id: string, data: EmployeeUpdate) =>
    api.put<Employee>(`/employees/${id}`, data),
  deleteEmployee: (id: string) => api.delete<void>(`/employees/${id}`),

  listVisitors: (p: ListParams = {}) =>
    api.get<Page<VisitorFull>>(`/visitors${qs(p)}`),
  updateVisitor: (id: string, data: VisitorUpdate) =>
    api.put<VisitorFull>(`/visitors/${id}`, data),
  deleteVisitor: (id: string) => api.delete<void>(`/visitors/${id}`),

  listVouchers: (p: ListParams = {}) =>
    api.get<Page<Voucher>>(`/vouchers${qs(p)}`),
  updateVoucher: (id: string, data: VoucherUpdate) =>
    api.put<Voucher>(`/vouchers/${id}`, data),
  deleteVoucher: (id: string) => api.delete<void>(`/vouchers/${id}`),
  importVouchers: (file: File) =>
    api.upload<VoucherImportResult>('/vouchers/import', file),

  listClaims: (p: ListParams = {}) =>
    api.get<Page<VoucherClaim>>(`/voucher-claims${qs(p)}`),
  createClaim: (data: { visitor_id: string; voucher_id: string }) =>
    api.post<VoucherClaim>('/voucher-claims', data),
  deleteClaim: (id: string) => api.delete<void>(`/voucher-claims/${id}`),

  listLogs: (
    p: ListParams & {
      action?: string
      user_type?: string
      visitor_name?: string
    } = {},
  ) => api.get<Page<LogEntry>>(`/logs${qs(p)}`),
}
