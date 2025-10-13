import { type ReactNode } from "react";

interface AuthLayoutProps {
  children: ReactNode;
  maxWidth?: string;
}

export function AuthLayout({ children, maxWidth = "max-w-md" }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 pt-8 pb-8 sm:p-8 bg-gray-50 dark:bg-gray-950">
      <div className={`${maxWidth} w-full`}>
        {children}
      </div>
    </div>
  );
}
