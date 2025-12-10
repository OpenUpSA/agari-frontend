import { useEffect, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { folioApi } from '@/utils/apiClient'
import { XCircle } from 'lucide-react'
import { Spinner } from '@/components/custom/Spinner'
import { Button } from '@/components/ui/button'
import { authService } from '@/services/authService'

export function EmailConfirmationHandler() {
  const search = useSearch({ strict: false }) as { token?: string; userid?: string }
  const [status, setStatus] = useState<'confirming' | 'success' | 'error'>('confirming')
  const [message, setMessage] = useState('')
  const [mounted, setMounted] = useState(false)
  const [countdown, setCountdown] = useState(8)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const confirmEmailChange = async () => {
      const token = search.token

      if (!token) {
        setStatus('error')
        setMessage('No confirmation token provided')
        return
      }

      try {
        await folioApi.confirmEmailChange(token)
        setStatus('success')
        
        const countdownInterval = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(countdownInterval)
              return 0
            }
            return prev - 1
          })
        }, 1000)
        
        setTimeout(async () => {
          await authService.logout()
          window.location.href = '/login?emailChanged=true'
        }, 8000)
      } catch (error) {
        setStatus('error')
        setMessage(error instanceof Error ? error.message : 'Failed to confirm email change')
        console.error('Email confirmation error:', error)
      }
    }

    confirmEmailChange()
  }, [mounted, search.token])

  if (!mounted) return null

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="text-center max-w-lg">
        
        {status === 'confirming' && (
          <div className="flex flex-col items-center gap-6">
            <Spinner size="lg" />
            <p className="text-base text-gray-600 dark:text-gray-400">
              Confirming your email change...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center gap-6">
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                Email Confirmed
              </h2>
              <p className="text-base text-gray-600 dark:text-gray-400">
                Your email has been successfully updated. You will be logged out and redirected to sign in with your new email.
              </p>
              <p className="text-base text-gray-500 dark:text-gray-500 pt-2">
                Redirecting in {countdown} seconds...
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-6">
            <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
              <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                Confirmation Failed
              </h2>
              <p className="text-base text-gray-600 dark:text-gray-400">
                {message}
              </p>
              <Button 
                onClick={() => window.location.href = '/login'}
                className="bg-green-800 hover:bg-green-900 text-white w-full mt-4"
              >
                Return to Login
              </Button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}