import { useState, useEffect } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AuthFooter, AuthHeader, AuthLayout, Logo, Text } from "@/components/custom";
import { LoginForm, OTPForm, InvalidCodeForm, TransitionPhase, TransitionItem } from "./login";
import { toast } from "sonner";

export function LoginScreen(props: any) {
  const search = useSearch({ strict: false }) as { emailChanged?: string };
  const [phase, setPhase] = useState<'username' | 'code' | 'invalid'>(props?.phase || 'username');
  const [email, setEmail] = useState('');
  const [invalidCodeReason, setInvalidCodeReason] = useState<'expired' | 'invalid'>(props?.invalidCodeReason || 'expired');
  const [otpKey, setOtpKey] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (search?.emailChanged === 'true') {
      toast.success('Email confirmed!', {
        description: 'Please sign in with your new email address to continue.',
        duration: 6000,
      });
    }
  }, [search]);

  const handleUsernameSuccess = (emailValue: string) => {
    setEmail(emailValue);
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
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Logo />
      </div>

      {phase === 'username' && (
        <>
          <div className="w-full max-w-[340px] bg-background rounded-xl shadow-md px-10 pt-8 pb-6">
            <div className="relative" style={{ minHeight: hasError ? '260px' : '184px' }}>
              <TransitionPhase isActive={phase === 'username'}>
                <TransitionItem isActive={phase === 'username'} delay={75} direction="up">
                  <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Login to AGARI</h1>
                    <p className="text-sm text-gray-600">Enter your email to continue.</p>
                  </div>
                </TransitionItem>
                <TransitionItem isActive={phase === 'username'} delay={150} direction="down">
                  <LoginForm onSuccess={handleUsernameSuccess} onErrorChange={setHasError} />
                </TransitionItem>
              </TransitionPhase>
            </div>
          </div>

          <Link
            to="/"
            className="mt-6 text-xs inline-flex items-center gap-1 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to Home
          </Link>
        </>
      )}

        {/* OTP phase */}
          {phase === 'code' && (
            <div className="w-full max-w-[340px] px-10 py-2">
              <div className="relative mb-6">
                <TransitionPhase isActive={phase === 'code'}>
                  <TransitionItem isActive={phase === 'code'} delay={200} direction="down">
                    <OTPForm 
                      key={otpKey} 
                      username={email} 
                      onBack={handleBack} 
                      onInvalidCode={handleInvalidCode} 
                      isActive={phase === 'code'} 
                    />
                  </TransitionItem>
                </TransitionPhase>
              </div>

              <button 
                type="button"
                onClick={handleBack}
                className="mt-16 text-xs inline-flex items-center gap-1 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 w-full justify-center"
              >
                <ArrowLeft className="h-3 w-3" />
                Not you?
              </button>
            </div>
          )}

        {/* Invalid/Expired code phase */}
      {phase === 'invalid' && (
        <div className="w-full max-w-[340px]">
          <TransitionPhase isActive={phase === 'invalid'}>
            <TransitionItem isActive={phase === 'invalid'} delay={150} direction="down">
              <Text variant="h2" className="text-center mb-10">
                {invalidCodeReason === 'expired' ? 'Code expired' : 'Invalid code'}
              </Text>
            </TransitionItem>
            <TransitionItem isActive={phase === 'invalid'} delay={200} direction="down">
              <InvalidCodeForm email={email} onBack={handleBack} onResendSuccess={handleResendSuccess} />
            </TransitionItem>
          </TransitionPhase>
        </div>
      )}
    </div>
  );
}
