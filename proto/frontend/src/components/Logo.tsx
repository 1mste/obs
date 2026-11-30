import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn('inline-block leading-none select-none', className)}
    >
      <span className="text-xl font-bold tracking-tight text-primary">
        Pimpolho
      </span>
    </Link>
  )
}
