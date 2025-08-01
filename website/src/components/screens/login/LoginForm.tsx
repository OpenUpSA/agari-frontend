import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LoginFormProps {
  onSuccess: (email: string) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");

  const mutation = useMutation({
    mutationFn: (newEmail: string) => {
      return axios.get(`http://localhost:3001/send-login-code?email=${newEmail}`);
    },
    onSuccess: () => {
      onSuccess(email);
    },
  });

  const isEmailValid = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.includes('@');
  };

  const handleContinue = () => {
    if (isEmailValid(email)) {
      mutation.mutate(email);
    }
  };

  return (
    <div className="space-y-4">
      <Input
        type="email"
        placeholder="ernestjust@howard.udu"
        className="bg-gray-50 text-gray-500"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button variant="" className="w-full" onClick={handleContinue} disabled={!isEmailValid(email) || mutation.isPending}>
        {mutation.isPending ? "Sending..." : "Continue"}
      </Button>
    </div>
  );
}
