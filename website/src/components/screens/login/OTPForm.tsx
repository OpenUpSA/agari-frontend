interface OTPFormProps {
  username: string;
  onBack: () => void;
  onInvalidCode: (reason?: 'expired' | 'invalid') => void;
  isActive?: boolean;
}

export function OTPForm({ username, onBack, onInvalidCode, isActive }: OTPFormProps) {

  return (
    <div className="text-center">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        If you are a verified user we will send a<br />
        temporary login link to <span className="font-medium text-gray-700 dark:text-gray-300">{username}</span>
      </p>
    </div>
  );
}
