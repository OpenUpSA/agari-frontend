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

  return (
    <div className={`flex ${alignmentClass} ${className}`}>
      <div
        className="w-[71px] h-[33px]"
        style={{
          backgroundImage: 'url(/logo-horizontal.svg)',
          backgroundSize: '70.6px 32.7px',
          backgroundPosition: 'center',
        }}
      />
    </div>
  );
}
