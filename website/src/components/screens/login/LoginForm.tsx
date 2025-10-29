import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail } from "lucide-react";
import { authService } from "@/services/authService";

interface LoginFormProps {
  onSuccess: (username: string) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'magic_link_url' && e.newValue) {
        const url = e.newValue;
        localStorage.removeItem('magic_link_url');
        localStorage.removeItem('magic_link_waiting');

        window.location.href = url;
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const mutation = useMutation({
    mutationFn: async (email: string) => {
      localStorage.setItem('magic_link_waiting', 'true');
      localStorage.setItem('magic_link_waiting_timestamp', Date.now().toString());
      
      setError(null);
      onSuccess(email);
      
      try {
        const result = await authService.createUserMagicLink(email, true);
        return email;
      } catch (error) {

        console.error('Magic link request error:', error);
        localStorage.removeItem('magic_link_waiting');
        throw error;
      }
    },
    onSuccess: (email: string) => {
    },
    onError: (error: Error) => {
      console.error('Magic link request error:', error);
      localStorage.removeItem('magic_link_waiting');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setError(null);
      mutation.mutate(username.trim());
    }
  };

  const isValid = username.trim().length > 0;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="email"
            placeholder="Email"
            className="pl-10 h-10 bg-white border-gray-300"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError(null);
            }}
            autoComplete="email"
            autoFocus
            disabled={mutation.isPending}
          />
        </div>

        {error && (
          <div className="text-sm text-red-600">
            {error}
          </div>
        )}

        <Button 
          type="submit"
          className="w-full h-10 bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50 font-medium"
          disabled={!isValid || mutation.isPending}
        >
          {mutation.isPending ? "Sending link..." : "Continue"}
        </Button>
      </form>
    </div>
  );
}
