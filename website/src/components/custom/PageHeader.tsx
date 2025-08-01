import { type ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  children?: ReactNode;
}

export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <div className="bg-white px-8 pt-6 pb-8 border-b border-zinc-200">
      <div className="flex h-10 w-full items-center justify-between">
        <h1 className="text-3xl font-bold leading-none tracking-tight text-zinc-950">
          {title}
        </h1>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
