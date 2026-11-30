import { api } from './client'
import type { VoucherClaimResponse, VoucherConsultResponse, VisitorInput } from '@/types'

export function consultVouchers(data: VisitorInput) {
  return api.post<VoucherConsultResponse>('/vouchers/consultar', data)
}

export function claimVoucher(data: VisitorInput) {
  return api.post<VoucherClaimResponse>('/vouchers/claim', data)
}
