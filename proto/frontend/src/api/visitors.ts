import { api } from './client'
import type { Visitor, VisitorBatchCreate } from '@/types'

export function registerVisitors(data: VisitorBatchCreate) {
  return api.post<Visitor[]>('/visitors', data)
}
