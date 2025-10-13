import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useEffect, useReducer, useRef, useState } from "react";

interface LogoProps {
  className?: string;
  align?: "left" | "center" | "right";
}

export function Logo({ className = "", align = "center" }: LogoProps) {
  const alignmentClass = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end"
  }[align];

  const userPrefs = useUserPrefs()
  // const bgUrl = useRef('')
  const [bgUrl, setBgUrl] = useState('')

  useEffect(() => {
    // bgUrl.current = userPrefs.theme === 'light' ? '/logo-horizontal.svg' : '/logo-horizontal-dark.svg'
    setBgUrl(userPrefs.theme === 'light' ? '/logo-horizontal.svg' : '/logo-horizontal-dark.svg')
  }, [userPrefs.theme])

  return (
    <div className={`flex ${alignmentClass} ${className}`}>
      <div
        className="w-[71px] h-[33px]"
        style={{
          backgroundImage: `url(${bgUrl})`,
          backgroundSize: '70.6px 32.7px',
          backgroundPosition: 'center',
        }}
      />
    </div>
  );
}
