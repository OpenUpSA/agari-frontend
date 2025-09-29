import * as React from 'react';
import { cn } from "@/utils/utils";

type SpinnerSize = "sm" | "md" | "lg";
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
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(`animate-spin ${sizeClass} ${colorClass}`, className)}
      {...props}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
};