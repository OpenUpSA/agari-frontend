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

export const Route = createFileRoute('/')({
  validateSearch: () => ({}),
  component: RouteComponent,
})

function RouteComponent() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    
    if (code) {
      return <MagicLinkCallback />
    }
  }
  
  return <LoginScreen />
}