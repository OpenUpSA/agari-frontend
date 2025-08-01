import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/custom";
import { Link } from "@tanstack/react-router";

interface InvalidCodeFormProps {
  email: string;
  onBack: () => void;
  onResendSuccess: () => void;
}

export function InvalidCodeForm({ email, onBack, onResendSuccess }: InvalidCodeFormProps) {
  const mutation = useMutation({
    mutationFn: () => {
      return axios.get(`http://localhost:3001/send-login-code?email=${email}`);
    },
    onSuccess: () => {
      onResendSuccess();
    },
  });

  const handleResend = () => {
    mutation.mutate();
  };

  // Mask email for display
  const maskEmail = (email: string) => {
    const [localPart, domain] = email.split('@');
    const maskedLocal = localPart.length > 2 
      ? localPart.substring(0, 2) + '******' 
      : '******';
    const maskedDomain = (domain?.length || 0) > 3 
      ? (domain?.substring(0, 3) || '') + '******' 
      : '******';
    return `${maskedLocal}@${maskedDomain}`;
  };

  return (
    <div className="space-y-10">
      <Text as="p" variant="small" className="text-center text-zinc-950">
        Resend a temporary login code to {maskEmail(email || '')}
        <br />
        <Link onClick={onBack} className="underline">Not you?</Link>
      </Text>
      
      <Button 
        variant="" 
        className="w-full" 
        onClick={handleResend} 
        disabled={mutation.isPending}
      >
        {mutation.isPending ? "Sending..." : "Resend"}
      </Button>
    </div>
  );
}
