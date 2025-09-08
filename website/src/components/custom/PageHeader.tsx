import { type ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  children?: ReactNode;
}

export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <div className="bg-white pt-6 pb-8 border-b border-zinc-200">
      <div className="container mx-auto px-4 sm:px-2 lg:px-8">
        <div className="flex h-10 w-full items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            {title}
          </h1>
          {children && <div>{children}</div>}
        </div>
      </div>
    </div>
  );
}
