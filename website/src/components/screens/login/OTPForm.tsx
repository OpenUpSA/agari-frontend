import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Spinner } from "@/components/custom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/authService";
import type { KeycloakTokenResponse } from "@/services/authService";
import { KeyRound, ArrowLeft, Search } from "lucide-react";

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
      setError("The login code you entered is incorrect.");
      setValue("");
    },
  });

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
    <div className="space-y-4">
        <div className="text-center space-y-3 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            Enter login code
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            If you are a verified user we will send a<br />
            temporary login code to <span className="font-medium text-gray-700 dark:text-gray-300">{username}</span>
          </p>
        </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <KeyRound className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            ref={otpRef}
            type="text"
            placeholder="Login code"
            value={value}
            onChange={handleInputChange}
            disabled={mutation.isPending}
            className="pl-10 h-10 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
            autoComplete="off"
          />
        </div>

        {error && (
          <div className="text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={!value.trim() || mutation.isPending}
          className="w-full h-10 bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50 font-medium"
        >
          {mutation.isPending ? "Verifying..." : "Continue"}
        </Button>
      </form>
    </div>
  );
}
