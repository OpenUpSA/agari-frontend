import { PulseLoader } from "react-spinners";
import { cn } from "@/utils/utils";

type SpinnerSize = "sm" | "md" | "lg";
type SpinnerColor = "primary" | "secondary" | "white" | "black";

interface SpinnerProps {
  size?: SpinnerSize;
  color?: SpinnerColor;
  className?: string;
  loading?: boolean;
}

const sizeMap = {
  sm: 8,
  md: 12,
  lg: 16,
};

const colorMap = {
  primary: "#348f41",
  secondary: "#949494",
  white: "#ffffff",
  black: "#000000",
};

export function Spinner({
  size = "md",
  color = "primary",
  className,
  loading = true,
}: SpinnerProps) {
  const spinnerColor = colorMap[color];
  const spinnerSize = sizeMap[size];

  return (
    <PulseLoader
      color={spinnerColor}
      loading={loading}
      size={spinnerSize}
      cssOverride={{}}
      className={cn(className)}
    />
  );
}
