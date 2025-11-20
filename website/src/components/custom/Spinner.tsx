import * as React from 'react';
import { cn } from "@/utils/utils";

type SpinnerSize = "sm" | "md" | "lg" | "xl";
type SpinnerColor = "primary" | "secondary" | "white" | "black";

interface SpinnerProps extends React.SVGProps<SVGSVGElement> {
  size?: SpinnerSize;
  color?: SpinnerColor;
  loading?: boolean;
}

const sizeMap = {
  sm: "h-4 w-4",
  md: "h-6 w-6", 
  lg: "h-8 w-8",
  xl: "h-12 w-12",
};

const colorMap = {
  primary: "text-green-600",
  secondary: "text-gray-500",
  white: "text-white",
  black: "text-black",
};

export const Spinner: React.FC<SpinnerProps> = ({
  size = "md",
  color = "primary",
  className,
  loading = true,
  ...props
}) => {
  if (!loading) return null;

  const sizeClass = sizeMap[size];
  const colorClass = colorMap[color];

  return (
    <div className={cn("inline-flex items-center justify-center", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        className={cn(`animate-spin ${sizeClass} ${colorClass}`)}
        style={{ transformOrigin: 'center' }}
        {...props}
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          opacity="0.25"
        />
        <path
          d="M12 2a10 10 0 0 1 10 10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
};

interface LoadingStateProps {
  message?: string;
  size?: SpinnerSize;
  color?: SpinnerColor;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ 
  message = 'Loading...', 
  size = 'lg',
  color = 'primary'
}) => {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <Spinner size={size} color={color} />
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">{message}</p>
      </div>
    </div>
  );
};

export const FullScreenLoader: React.FC<{ message?: string }> = ({ 
  message = 'Loading...' 
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <Spinner size="lg" color="primary" />
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">{message}</p>
      </div>
    </div>
  );
};