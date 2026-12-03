'use client'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { Eye, EyeOff } from 'lucide-react'
import { type InputHTMLAttributes, forwardRef, useState } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, type, ...props }, ref) => {
    const tCommon = useTranslations('common')
    const isPassword = type === 'password'
    const [showPassword, setShowPassword] = useState(false)

    const input = (
      <input
        ref={ref}
        id={id}
        type={isPassword && showPassword ? 'text' : type}
        className={cn(
          'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm placeholder:text-slate-400',
          'focus:outline-none focus:ring-2 focus:ring-[#1D9E75] focus:border-transparent',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
          error && 'border-red-500 focus:ring-red-500',
          isPassword && 'pe-10',
          className
        )}
        {...props}
      />
    )

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label>
        )}
        {isPassword ? (
          <div className="relative">
            {input}
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              aria-label={showPassword ? tCommon('hidePassword') : tCommon('showPassword')}
              className="absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        ) : (
          input
        )}
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
export default Input
