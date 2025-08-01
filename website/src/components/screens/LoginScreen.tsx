import { useState } from "react";
import { AuthFooter, AuthHeader, AuthLayout, Logo, Text } from "@/components/custom";
import { LoginForm, OTPForm, InvalidCodeForm, TransitionPhase, TransitionItem } from "./login";

export function LoginScreen(props:any) {
  const [phase, setPhase] = useState<'email' | 'otp' | 'invalid'>(props?.phase || 'email');
  const [userEmail, setUserEmail] = useState('');
  const [invalidCodeReason, setInvalidCodeReason] = useState<'expired' | 'invalid'>(props?.invalidCodeReason || 'expired');
  const [otpKey, setOtpKey] = useState(0);

  const handleEmailSuccess = (email: string) => {
    setUserEmail(email);
    setPhase('otp');
  };

  const handleBack = () => {
    setPhase('email');
  };

  const handleInvalidCode = (reason: 'expired' | 'invalid' = 'invalid') => {
    setInvalidCodeReason(reason);
    setPhase('invalid');
  };

  const handleResendSuccess = () => {
    // Increment key to force OTPForm to remount and clear/refocus
    setOtpKey(prev => prev + 1);
    setPhase('otp');
  };

  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <div className="relative min-h-[400px]">
        {/* Email phase */}
        <TransitionPhase isActive={phase === 'email'}>
          <TransitionItem isActive={phase === 'email'} delay={75} direction="up">
            <AuthHeader title="Login to AGARI" />
          </TransitionItem>
          <TransitionItem isActive={phase === 'email'} delay={150} direction="down">
            <LoginForm onSuccess={handleEmailSuccess} />
          </TransitionItem>
          <TransitionItem isActive={phase === 'email'} delay={200} direction="down">
            <AuthFooter />
          </TransitionItem>
        </TransitionPhase>

        {/* OTP phase */}
        <TransitionPhase isActive={phase === 'otp'}>
          <TransitionItem isActive={phase === 'otp'} delay={75} direction="up">
            <Logo className="mb-4" />
          </TransitionItem>
          <TransitionItem isActive={phase === 'otp'} delay={150} direction="down">
            <Text variant="h2" className="text-center mb-10">Enter login code</Text>
          </TransitionItem>
          <TransitionItem isActive={phase === 'otp'} delay={200} direction="down">
            <OTPForm key={otpKey} email={userEmail} onBack={handleBack} onInvalidCode={handleInvalidCode} isActive={phase === 'otp'} />
          </TransitionItem>
        </TransitionPhase>

        {/* Invalid/Expired code phase */}
        <TransitionPhase isActive={phase === 'invalid'}>
          <TransitionItem isActive={phase === 'invalid'} delay={75} direction="up">
            <Logo className="mb-4" />
          </TransitionItem>
          <TransitionItem isActive={phase === 'invalid'} delay={150} direction="down">
            <Text variant="h2" className="text-center mb-10">
              {invalidCodeReason === 'expired' ? 'Code expired' : 'Invalid code'}
            </Text>
          </TransitionItem>
          <TransitionItem isActive={phase === 'invalid'} delay={200} direction="down">
            <InvalidCodeForm email={userEmail} onBack={handleBack} onResendSuccess={handleResendSuccess} />
          </TransitionItem>
        </TransitionPhase>
      </div>
    </AuthLayout>
  );
}
