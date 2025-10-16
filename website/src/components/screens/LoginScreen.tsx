import { useState } from "react";
import { AuthFooter, AuthHeader, AuthLayout, Logo, Text } from "@/components/custom";
import { LoginForm, OTPForm, InvalidCodeForm, TransitionPhase, TransitionItem } from "./login";

export function LoginScreen(props:any) {
  const [phase, setPhase] = useState<'username' | 'code' | 'invalid'>(props?.phase || 'username');
  const [username, setUsername] = useState('');
  const [invalidCodeReason, setInvalidCodeReason] = useState<'expired' | 'invalid'>(props?.invalidCodeReason || 'expired');
  const [otpKey, setOtpKey] = useState(0);

  const handleUsernameSuccess = (usernameValue: string) => {
    setUsername(usernameValue);
    setPhase('code');
  };

  const handleBack = () => {
    setPhase('username');
  };

  const handleInvalidCode = (reason: 'expired' | 'invalid' = 'invalid') => {
    setInvalidCodeReason(reason);
    setPhase('invalid');
  };

  const handleResendSuccess = () => {
    // Increment key to force OTPForm to remount and clear/refocus
    setOtpKey(prev => prev + 1);
    setPhase('code');
  };

  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <div className="relative min-h-[400px]">
        {/* Username phase */}
        <TransitionPhase isActive={phase === 'username'}>
          <TransitionItem isActive={phase === 'username'} delay={75} direction="up">
            <AuthHeader title="Login to AGARI" subtitle="Enter your email to continue." />
          </TransitionItem>
          <TransitionItem isActive={phase === 'username'} delay={150} direction="down">
            <LoginForm onSuccess={handleUsernameSuccess} />
          </TransitionItem>
          <TransitionItem isActive={phase === 'username'} delay={200} direction="down">
            <AuthFooter />
          </TransitionItem>
        </TransitionPhase>

        {/* OTP phase */}
        <TransitionPhase isActive={phase === 'code'}>
          <TransitionItem isActive={phase === 'code'} delay={75} direction="up">
            <Logo className="mb-4" />
          </TransitionItem>
          {/* <TransitionItem isActive={phase === 'code'} delay={150} direction="down">
            <Text variant="h2" className="text-center mb-10">Enter login code</Text>
          </TransitionItem> */}
          <TransitionItem isActive={phase === 'code'} delay={200} direction="down">
            <OTPForm key={otpKey} username={username} onBack={handleBack} onInvalidCode={handleInvalidCode} isActive={phase === 'code'} />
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
            <InvalidCodeForm username={username} onBack={handleBack} onResendSuccess={handleResendSuccess} />
          </TransitionItem>
        </TransitionPhase>
      </div>
    </AuthLayout>
  );
}
