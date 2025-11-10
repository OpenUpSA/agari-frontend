import { useEffect, useCallback, useRef } from 'react'
import { authService } from '@/services/authService'
import { toast } from 'sonner'

interface TokenInfo {
  token: string
  expiresAt: number
}

let isRefreshing = false
let refreshPromise: Promise<string> | null = null

export function useTokenManager() {
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const warningShownRef = useRef(false)
  const lastRefreshAttempt = useRef(0)
  const consecutiveFailures = useRef(0)

  const getTokenInfo = useCallback((): TokenInfo | null => {
    const token = authService.getToken()
    if (!token) return null

    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      const expiresAt = payload.exp * 1000
      return { token, expiresAt }
    } catch (error) {
      return null
    }
  }, [])

  const refreshToken = useCallback(async (): Promise<string | null> => {
    if (isRefreshing && refreshPromise) {
      try {
        return await refreshPromise
      } catch (error) {
        return null
      }
    }

    const now = Date.now()
    if (now - lastRefreshAttempt.current < 30000) {
      return null
    }

    isRefreshing = true
    lastRefreshAttempt.current = now
    
    refreshPromise = (async () => {
      try {
        const newToken = await authService.refreshAccessToken()
        warningShownRef.current = false
        consecutiveFailures.current = 0
        return newToken
      } catch (error) {
        consecutiveFailures.current++
        throw error
      }
    })()

    try {
      const result = await refreshPromise
      return result
    } catch (error) {
      return null
    } finally {
      isRefreshing = false
      refreshPromise = null
    }
  }, [])

  const handleSessionExpiry = useCallback(async () => {
    try {
      const newToken = await refreshToken()
      if (newToken) {
        return true
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
    }

    if (consecutiveFailures.current >= 20) {
      if (!warningShownRef.current) {
        warningShownRef.current = true
        
        authService.logout()
        window.location.href = '/'
      }
    }
    
    return false
  }, [refreshToken])

  const checkTokenAndRefresh = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      return
    }

    const tokenInfo = getTokenInfo()
    
    if (!tokenInfo) {
      consecutiveFailures.current++
      
      if (consecutiveFailures.current >= 3) {
        await handleSessionExpiry()
      }
      return
    }

    consecutiveFailures.current = 0

    const now = Date.now()
    const timeUntilExpiry = tokenInfo.expiresAt - now
    
    const refreshThreshold = 5 * 60 * 1000
    
    if (timeUntilExpiry <= refreshThreshold) {
      const newToken = await refreshToken()
      
      if (!newToken && consecutiveFailures.current >= 3) {
        await handleSessionExpiry()
      }
    }
  }, [getTokenInfo, refreshToken, handleSessionExpiry])

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      return
    }

    checkTokenAndRefresh()

    intervalRef.current = setInterval(() => {
      checkTokenAndRefresh()
    }, 2 * 60 * 1000)

    const handleVisibilityChange = () => {
      if (!document.hidden && authService.isAuthenticated()) {
        setTimeout(() => {
          checkTokenAndRefresh()
        }, 500)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [checkTokenAndRefresh])

  const manualRefresh = useCallback(async () => {
    const newToken = await refreshToken()
    if (!newToken) {
      await handleSessionExpiry()
      return false
    }
    return true
  }, [refreshToken, handleSessionExpiry])

  return {
    manualRefresh,
    checkTokenAndRefresh
  }
}

