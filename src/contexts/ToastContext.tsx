import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import * as ToastPrimitive from '@radix-ui/react-toast'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastTone = 'default' | 'success' | 'error'

interface ToastItem {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

interface ToastContextType {
  toast: (options: { title: string; description?: string; tone?: ToastTone }) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

let nextToastId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const toast = useCallback(
    ({ title, description, tone = 'default' }: { title: string; description?: string; tone?: ToastTone }) => {
      const id = nextToastId++
      setItems((prev) => [...prev.slice(-3), { id, title, description, tone }])
    },
    []
  )

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right" duration={3200}>
        {children}

        {items.map((item) => (
          <ToastPrimitive.Root
            key={item.id}
            open
            onOpenChange={(open) => {
              if (!open) dismiss(item.id)
            }}
            className={cn(
              'group pointer-events-auto relative flex w-full items-start gap-2.5 overflow-hidden rounded-xl border bg-surface px-3.5 py-3 shadow-lg transition-all animate-fade-in-up',
              item.tone === 'error' && 'border-danger/30',
              item.tone === 'success' && 'border-success/30',
              item.tone === 'default' && 'border-border'
            )}
          >
            {item.tone === 'success' && (
              <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
            )}
            {item.tone === 'error' && (
              <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            )}
            {item.tone === 'default' && (
              <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            )}

            <div className="flex-1 min-w-0">
              <ToastPrimitive.Title className="text-xs font-semibold text-ink">
                {item.title}
              </ToastPrimitive.Title>
              {item.description && (
                <ToastPrimitive.Description className="text-[11px] text-ink-secondary mt-0.5 truncate">
                  {item.description}
                </ToastPrimitive.Description>
              )}
            </div>

            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="text-ink-muted hover:text-ink transition-colors p-0.5 rounded cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}

        <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[min(340px,calc(100vw-2rem))] outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
