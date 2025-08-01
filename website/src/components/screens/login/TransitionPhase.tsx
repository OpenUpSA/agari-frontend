import { type ReactNode } from "react";
import { cn } from "@/utils/utils";

interface TransitionPhaseProps {
  isActive: boolean;
  children: ReactNode;
  className?: string;
}

export function TransitionPhase({ isActive, children, className }: TransitionPhaseProps) {
  return (
    <div className={cn(
      "absolute inset-0 transition-all duration-500 ease-in-out",
      isActive 
        ? "opacity-100 scale-100" 
        : "opacity-0 scale-95 pointer-events-none",
      className
    )}>
      {children}
    </div>
  );
}

interface TransitionItemProps {
  isActive: boolean;
  delay?: number;
  children: ReactNode;
  className?: string;
  direction?: "up" | "down";
}

export function TransitionItem({ 
  isActive, 
  delay = 0, 
  children, 
  className,
  direction = "up" 
}: TransitionItemProps) {
  const delayClass = delay === 75 ? "delay-75" : delay === 150 ? "delay-150" : delay === 200 ? "delay-200" : "";
  const translateClass = direction === "up" ? "-translate-y-4" : "translate-y-4";
  
  return (
    <div className={cn(
      "transition-all duration-300",
      delayClass,
      isActive ? "translate-y-0 opacity-100" : `${translateClass} opacity-0`,
      className
    )}>
      {children}
    </div>
  );
}
