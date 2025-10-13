import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Text, Spinner } from "@/components/custom";
import { Button } from "@/components/ui/button";
import { authService } from "@/services/authService";
import type { KeycloakTokenResponse } from "@/services/authService";
import { Key, ArrowLeft } from "lucide-react";

interface OTPFormProps {
  username: string;
  onBack: () => void;
  onInvalidCode: (reason?: 'expired' | 'invalid') => void;
  isActive?: boolean;
}

export function OTPForm({ username, onBack, onInvalidCode, isActive }: OTPFormProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: async (inputValue: string) => {
      try {
        return await authService.exchangeCodeForToken(inputValue);
      } catch (codeError) {
        console.log('Authorization code failed, trying as password...', codeError);
        try {
          return await authService.login(username, inputValue);
        } catch (passwordError) {
          throw codeError;
        }
      }
    },
    onSuccess: (tokenResponse: KeycloakTokenResponse) => {
      localStorage.setItem('agari_fresh_login', 'true');
      localStorage.setItem('agari_login_email', username);
      
      window.location.href = '/projects';
    },
    onError: (error: Error) => {
      console.error('Authentication error:', error);
      
      const isExpired = error.message.toLowerCase().includes('expired');
      onInvalidCode(isExpired ? 'expired' : 'invalid');
      setError("The login code or password you entered is incorrect.");
      setValue("");
    },
  });

  const extractDisplayName = (userInfo: any) => {
    const email = userInfo.email || userInfo.username || '';
    const localPart = email.split('@')[0];
    
    return localPart
      .replace(/\./g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

  const showWelcomeToast = (name: string) => {
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 z-50';
    toast.innerHTML = `
      <svg class="w-5 h-5 text-green-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
      </svg>
      <span>Welcome back, ${name}!</span>
      <button class="ml-2 text-green-800 hover:text-green-800" onclick="this.parentElement.remove()">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 5000);
  };

  const handleContinue = () => {
    if (value.trim()) {
      setError(null);
      mutation.mutate(value.trim());
    }
  };

  // Focus when component becomes active
  useEffect(() => {
    if (isActive !== false) {
      // Longer delay to ensure transitions have completed
      const timer = setTimeout(() => {
        otpRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleContinue();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
    if (error) {
      setError(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <Text variant="body" className="text-gray-600 dark:text-gray-400">
          We sent a temporary login code to<br />
          <span className="font-medium text-gray-900 dark:text-gray-100">{username}</span>
        </Text>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            ref={otpRef}
            type="password"
            value={value}
            onChange={handleInputChange}
            placeholder="Login code"
            className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 pl-10"
            disabled={mutation.isPending}
            autoComplete="current-password"
          />
        </div>
        
        {error && (
          <div className="text-sm text-red-600">
            {error}
          </div>
        )}
        
        <Button 
          type="submit"
          className="w-full h-10 bg-green-800 hover:bg-green-800/90 text-gray-50 font-medium"
          disabled={!value.trim() || mutation.isPending}
        >
          {mutation.isPending ? "Verifying..." : "Continue"}
        </Button>

        {mutation.isPending && (
          <div className="flex justify-center mt-4">
            <Spinner size="sm" />
          </div>
        )}
      </form>
      
      <div className="text-center">
        <button 
          type="button"
          onClick={onBack} 
          className="text-gray-500 text-sm hover:text-gray-700 flex items-center justify-center gap-1 bg-transparent border-none cursor-pointer mx-auto"
        >
          <ArrowLeft className="h-3 w-3" />
          Not you?
        </button>
      </div>

 
    </div>
  );
}
