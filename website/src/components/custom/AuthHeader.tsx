import { Logo } from "@/components/custom/Logo";
import { Text } from "./Text";
import { cn } from "@/utils/utils";
import React from "react";

interface AuthHeaderProps extends Omit<React.ComponentProps<typeof Text>, 'children'> {
  title: string;
  subtitle?: string;
  compact?: boolean;
  align?: "center" | "left";
}

export function AuthHeader({ title, subtitle, compact, align = "center", className, ...props }: AuthHeaderProps) {
  const alignClasses = align === "left" ? "items-start" : "items-center";
  const textAlign = align === "left" ? "text-left" : "text-center";
  
  return (
    <div className={cn("flex flex-col", alignClasses)}>
      <Logo className={cn("mb-4")} align={align} />
      <div className={cn(textAlign, !compact && "mb-10")}>
        <Text variant={"h2"} size={compact ? "2xl" : "3xl"} className={className} {...props}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="body" size="sm" className="text-zinc-500 mt-1.5 dark:text-zinc-400">
            {subtitle}
          </Text>
        )}
      </div>
    </div>
  );
}
