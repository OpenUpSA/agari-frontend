import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useEffect, useState } from "react";

interface LogoProps {
  className?: string;
  align?: "left" | "center" | "right";
  themeOverride?: "light" | "dark";
}

export function Logo({ className = "", align = "center", themeOverride }: LogoProps) {
  const alignmentClass = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end"
  }[align];

  const userPrefs = useUserPrefs()
  // const bgUrl = useRef('')
  const [bgUrl, setBgUrl] = useState('')

  useEffect(() => {
    const theme = themeOverride ?? userPrefs.theme
    // bgUrl.current = userPrefs.theme === 'light' ? '/logo-horizontal.svg' : '/logo-horizontal-dark.svg'
    setBgUrl(theme === 'light' ? '/logo-horizontal.svg' : '/logo-horizontal-dark.svg')
  }, [themeOverride, userPrefs.theme])

  return (
    <div className={`flex ${alignmentClass} ${className}`}>
      {/* Drawn at the SVG's own 72x34 size: the old background image was
          scaled to 70.6x32.7 and centred on fractional pixels, which blurred it. */}
      {bgUrl ? (
        <img src={bgUrl} alt="AGARI" width={72} height={34} className="block" />
      ) : (
        <div className="w-[72px] h-[34px]" />
      )}
    </div>
  );
}
