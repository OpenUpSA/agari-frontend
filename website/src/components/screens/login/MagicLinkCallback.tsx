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
              <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; background: #f5f5f5;">
                <div style="background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; max-width: 500px;">
                  <h2 style="color: #2e7d32; margin-bottom: 16px;">✓ Opening in new tab</h2>
                  <p style="color: #666; margin-bottom: 16px;">Please check your browser tabs for the login page.</p>
                  <p style="color: #999; font-size: 14px;">You can close this tab.</p>
                </div>
              </div>
            `;
            return;
          } else {
            document.body.innerHTML = `
              <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; background: #f5f5f5;">
                <div style="background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; max-width: 500px;">
                  <h2 style="color: #1976d2; margin-bottom: 16px;">Open in New Tab</h2>
                  <p style="color: #666; margin-bottom: 24px;">For the best experience, please open this link in a new browser tab.</p>
                  <a href="${window.location.href}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 12px 24px; background-color: #1976d2; color: white; text-decoration: none; border-radius: 4px; font-weight: 500;">
                    Click Here to Continue
                  </a>
                </div>
              </div>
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
        <p className="mt-4 text-gray-600">Completing your login...</p>
      </div>
    </div>
  );
}