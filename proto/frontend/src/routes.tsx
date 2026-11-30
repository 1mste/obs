import { createBrowserRouter } from 'react-router-dom'

import { PublicShell } from '@/components/PublicShell'
import Home from '@/pages/Home'
import Cadastrar from '@/pages/voucher/Cadastrar'
import Consultar from '@/pages/voucher/Consultar'
import AdminLogin from '@/pages/admin/Login'
import AdminDashboard from '@/pages/admin/Dashboard'

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <PublicShell>
        <Home />
      </PublicShell>
    ),
  },
  {
    path: '/voucher/cadastrar',
    element: (
      <PublicShell>
        <Cadastrar />
      </PublicShell>
    ),
  },
  {
    path: '/voucher/consultar',
    element: (
      <PublicShell>
        <Consultar />
      </PublicShell>
    ),
  },
  { path: '/admin', element: <AdminLogin /> },
  { path: '/admin/dashboard', element: <AdminDashboard /> },
])
