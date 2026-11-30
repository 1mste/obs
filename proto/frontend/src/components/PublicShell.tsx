import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, LifeBuoy, MessageCircleQuestion } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Logo } from '@/components/Logo'
import { HELP_URL, HELPDESK_URL } from '@/config'

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-card px-4 py-3 sm:px-6">
        <Link to="/">
          <Logo />
        </Link>
        <Button
          render={<Link to="/admin" />}
          variant="ghost"
          size="icon"
          title="Área administrativa"
        >
          <KeyRound className="size-5" />
        </Button>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <footer className="flex justify-end gap-2 border-t border-transparent bg-transparent px-4 py-3 sm:px-6">
        <Button
          render={
            <a href={HELP_URL} target="_blank" rel="noopener noreferrer" />
          }
          variant="outline"
          size="sm"
          title="Ajuda"
        >
          <MessageCircleQuestion className="size-4" />
          <span className="hidden sm:inline">Ajuda</span>
        </Button>
        <Button
          render={
            <a href={HELPDESK_URL} target="_blank" rel="noopener noreferrer" />
          }
          variant="outline"
          size="sm"
          title="Helpdesk"
        >
          <LifeBuoy className="size-4" />
          <span className="hidden sm:inline">Helpdesk</span>
        </Button>
      </footer>
    </div>
  )
}
