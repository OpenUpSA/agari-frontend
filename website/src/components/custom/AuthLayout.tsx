import { type ReactNode } from "react";
import { DecorativePanel } from "./DecorativePanel";

interface AuthLayoutProps {
  children: ReactNode;
  maxWidth?: string;
}

export function AuthLayout({ children, maxWidth = "max-w-md" }: AuthLayoutProps) {
  return (
    <div className="flex font-sans">
      <div className="flex-1 flex flex-col justify-center items-center p-4 pt-8 pb-8 sm:p-8">
        <div className={`${maxWidth} w-full`}>
          {children}
        </div>
      </div>
      <DecorativePanel />
    </div>
  );
}
