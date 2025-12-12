import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useEffect, useState } from "react";

interface AfCDCLogoProps {
  className?: string;
  align?: "left" | "center" | "right";
  themeOverride?: "light" | "dark";
}

export function AfCDCLogo({ className = "", align = "center", themeOverride }: AfCDCLogoProps) {
  const alignmentClass = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end"
  }[align];

  const userPrefs = useUserPrefs()
  const [bgUrl, setBgUrl] = useState('')

  useEffect(() => {
    const theme = themeOverride ?? userPrefs.theme
    // Using the same SVG for both themes since the Africa CDC logo has fixed brand colors
    // If a dark version becomes available, add: /AfCDC-logo-dark.svg
    setBgUrl(theme === 'light' ? '/AfCDC-logo.svg' : '/AfCDC-logo.svg')
  }, [themeOverride, userPrefs.theme])

  return (
    <div className={`flex ${alignmentClass} ${className}`}>
      <div
        className="w-[100px] h-[25px] sm:w-[120px] sm:h-[30px]"
        style={{
          backgroundImage: `url(${bgUrl})`,
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
    </div>
  );
}