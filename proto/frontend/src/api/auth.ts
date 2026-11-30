import { api } from './client'
import type { EmployeeProfile } from '@/types'

export interface LoginResponse {
  access_token: string
  token_type: string
  name: string
  username: string
  profile: EmployeeProfile
}

export function login(data: { username: string; password: string }) {
  return api.post<LoginResponse>('/auth/login', data)
}
