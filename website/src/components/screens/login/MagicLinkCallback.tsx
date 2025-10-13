import { useEffect, useState } from "react";
import { authService } from "@/services/authService";
import { Spinner } from "@/components/custom";


export function MagicLinkCallback() {
  const [status, setStatus] = useState<'idle' | 'processing' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const handleCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      
      if (code) {
        const isAlreadyNewTab = window.opener !== null;
        
        if (!isAlreadyNewTab) {
          const newTab = window.open(window.location.href, '_blank');
          
          if (newTab) {
            document.body.innerHTML = `
              <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f5f5f5;">
                <div style="text-align: center;">
                  <div class="spinner" style="width: 48px; height: 48px; border: 4px solid #ccc; border-top-color: #2e7d32; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px;"></div>
                  <p style="font-family: sans-serif; color: #666; font-size: 16px;">Logging you in...</p>
                </div>
              </div>
              <style>
                @keyframes spin { 
                  to { transform: rotate(360deg); } 
                }
              </style>
            `;
            return;
          } else {
            document.body.innerHTML = `
              <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f5f5f5;">
                <div style="text-align: center;">
                  <div class="spinner" style="width: 48px; height: 48px; border: 4px solid #ccc; border-top-color: #1976d2; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px;"></div>
                  <p style="font-family: sans-serif; color: #666; font-size: 16px;">Logging you in...</p>
                </div>
              </div>
              <style>
                @keyframes spin { 
                  to { transform: rotate(360deg); } 
                }
              </style>
            `;
            return;
          }
        }
        
        sessionStorage.removeItem('magic_link_new_tab_opened');
      }

      if (window.self !== window.top) {
        try {
          window.top!.location.href = window.location.href;
          return;
        } catch (e) {
          window.open(window.location.href, '_blank');
          return;
        }
      }
      
      if (!code) {
        setStatus('idle');
        return;
      }

      setStatus('processing');

      try {
        const tokenResponse = await authService.exchangeCodeForToken(code);
        
        try {
          const payload = JSON.parse(atob(tokenResponse.access_token.split('.')[1]));
          const userEmail = payload.email || payload.preferred_username || 'User';
          localStorage.setItem('agari_login_email', userEmail);
        } catch (decodeError) {
          console.warn('Could not decode token for email:', decodeError);
          const savedEmail = localStorage.getItem('agari_login_email') || 'User';
          localStorage.setItem('agari_login_email', savedEmail);
        }
        
        window.history.replaceState({}, document.title, window.location.pathname);
        
        localStorage.setItem('agari_fresh_login', 'true');
        
        window.location.href = '/projects';
        
      } catch (error) {
        console.error('Magic link callback error:', error);
        setStatus('error');
        setErrorMessage(
          error instanceof Error 
            ? error.message 
            : 'Authentication failed. Please try logging in again.'
        );
      }
    };

    handleCallback();
  }, []);

  if (status === 'idle') {
    return null;
  }

  if (status === 'error') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 m-4">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <svg 
                className="h-6 w-6 text-red-600" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth="2" 
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Authentication Failed
            </h2>
            <p className="text-gray-600 mb-6">
              {errorMessage}
            </p>
            <button
              onClick={() => {
                window.history.replaceState({}, document.title, window.location.pathname);
                window.location.reload();
              }}
              className="w-full bg-green-800 hover:bg-green-800/90 text-white font-medium py-2 px-4 rounded-md"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50">
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <Spinner size="lg" />
      </div>
    </div>
  );
}