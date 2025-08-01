import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Text, Spinner } from "@/components/custom";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Link, useNavigate } from "@tanstack/react-router";

interface OTPFormProps {
  email: string;
  onBack: () => void;
  onInvalidCode: (reason?: 'expired' | 'invalid') => void;
  isActive?: boolean;
}

export function OTPForm({ email, onBack, onInvalidCode, isActive }: OTPFormProps) {
  const [value, setValue] = useState("");
  const navigate = useNavigate();
  const otpRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: (otp: string) => {
      return axios.get(`http://localhost:3001/check-otp?otp=${otp}`);
    },
    onSuccess: (response) => {
      if (response.data?.success) {
        navigate({ to: "/create-account" });
      }
    },
    onError: (error: any) => {
      // Handle invalid or expired code
      if (error?.response?.status === 400 || error?.response?.status === 401) {
        const errorMessage = error?.response?.data?.error || '';
        const reason = errorMessage.toLowerCase().includes('expired') ? 'expired' : 'invalid';
        onInvalidCode(reason);
      }
    },
  });

  useEffect(() => {
    if (value.length === 6) {
      mutation.mutate(value);
    }
  }, [value]);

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

  // Handle numeric input only
  const handleChange = (newValue: string) => {
    // Only allow numeric characters
    const numericValue = newValue.replace(/[^0-9]/g, '');
    setValue(numericValue);
  };

  return (
    <div className="space-y-10">
      <Text as="p" variant="small" className="text-center text-zinc-950">
        We sent a temporary login code to {email}
        <br />
        <Link onClick={onBack} className="underline">Not you?</Link>
      </Text>
      
      <div className="space-y-2">
        <Text as="p" variant="body-medium" className="text-center text-zinc-950">Enter login code</Text>
        
        <div className="flex justify-center">
          <InputOTP
            ref={otpRef}
            maxLength={6}
            value={value}
            onChange={handleChange}
            disabled={mutation.isPending}
            pattern="^[0-9]+$"
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
                
        <Text as="p" variant="small" className="text-center text-zinc-500">
          Please enter the one-time password sent to your email.
        </Text>

        {mutation.isPending && (
          <div className="flex justify-center mt-4">
            <Spinner size="sm" />
          </div>
        )}
        
      </div>
    </div>
  );
}
