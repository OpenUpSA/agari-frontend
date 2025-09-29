import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail } from "lucide-react";

interface LoginFormProps {
  onSuccess: (username: string) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onSuccess(username.trim());
    }
  };

  const isValid = username.trim().length > 0;

  return (
    <div className="mt-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="email"
            placeholder="Email"
            className="pl-10 h-12 bg-gray-50 border-gray-200"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="email"
            autoFocus
          />
        </div>

        <Button 
          type="submit"
          className="w-full h-10 bg-green-800 hover:bg-green-800/90 text-gray-50 font-medium"
          disabled={!isValid}
        >
          Continue
        </Button>
      </form>


    </div>
  );
}
