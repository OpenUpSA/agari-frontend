import { type ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  children?: ReactNode;
  tabs?: ReactNode;
}

export function PageHeader({ title, children, tabs }: PageHeaderProps) {
  return (
    <div className={`bg-white pt-6 ${tabs ? 'pb-0' : 'pb-8'} border-b border-zinc-200`}>
      <div className="container mx-auto px-4 sm:px-2 lg:px-8">
        <div className={`flex h-10 w-full items-center justify-between ${tabs ? 'mb-0' : 'mb-0'}`}>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            {title}
          </h1>
          {children && <div>{children}</div>}
        </div>
        {tabs && (
          <nav className="flex space-x-8 -mb-px mt-6">
            {tabs}
          </nav>
        )}
      </div>
    </div>
  );
}
