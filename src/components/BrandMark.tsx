import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  showWordmark?: boolean
}

export function BrandMark({ className, showWordmark = true }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 rounded-lg"
      >
        <rect width="32" height="32" rx="8" className="fill-ink" />
        <path
          d="M13.2 18.8a4 4 0 0 0 5.66 0l3.54-3.54a4 4 0 0 0-5.66-5.66l-1.42 1.42"
          className="stroke-surface"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M18.8 13.2a4 4 0 0 0-5.66 0l-3.54 3.54a4 4 0 0 0 5.66 5.66l1.42-1.42"
          className="stroke-accent"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-ink">
          UShort
        </span>
      )}
    </span>
  )
}
