import { Text } from "./Text";

interface AuthFooterProps {
  className?: string;
}

const AuthText = (props) => <Text as="p" variant="small" size="xs" className="mt-3 text-center">{props.children}</Text>

export function AuthFooter({ className = "" }: AuthFooterProps) {
  return (
    <div className={className}>
      <AuthText>
        By continuing, you agree to AGARI's <a href="#" className="underline">Privacy Policy</a>
      </AuthText>
      <AuthText>
        No account? Request access contact your <a href="#" className="underline">National Health Service</a>
      </AuthText>
    </div>
  );
}
