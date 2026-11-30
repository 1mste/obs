import { api } from './client'
import type { VerifyCredentialRequest, VerifyCredentialResponse } from '@/types'

export function verifyCredential(data: VerifyCredentialRequest) {
  return api.post<VerifyCredentialResponse>('/employees/verify-credential', data)
}
