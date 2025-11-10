if (typeof window !== 'undefined' && window.self !== window.top) {
  try {
    window.top!.location.href = window.location.href;
  } catch (e) {
    window.open(window.location.href, '_blank');
  }
}

import { LoginScreen } from '@/components/screens/LoginScreen'
import { MagicLinkCallback } from '@/components/screens/login/MagicLinkCallback'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import Landing from '@/components/landing/pages/Landing'

export const Route = createFileRoute('/')({
  validateSearch: () => ({}),
  component: RouteComponent,
})

function RouteComponent() {
  const [hasCode, setHasCode] = useState<boolean | null>(null)
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setHasCode(params.has('code'))
  }, [])
  
  if (hasCode === null) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />
  }
  
  if (hasCode) {
    return <MagicLinkCallback />
  }

  return <Landing/>
  
  return <LoginScreen />
}