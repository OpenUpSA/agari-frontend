import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';

interface CommandContextType {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  value: string;
  onValueChange: (value: string) => void;
}

const CommandContext = createContext<CommandContextType | undefined>(undefined);

const Command: React.FC<{ children: React.ReactNode, value?: string, onValueChange?: (value: string) => void }> = ({ children, value = '', onValueChange = () => {} }) => {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <CommandContext.Provider value={{ searchTerm, setSearchTerm, value, onValueChange }}>
      <div className="flex h-full w-full flex-col overflow-hidden rounded-md bg-white text-gray-900 dark:bg-slate-900 dark:text-gray-50">
        {children}
      </div>
    </CommandContext.Provider>
  );
};

const CommandInput: React.FC<Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>> = (props) => {
  const { searchTerm, setSearchTerm } = useContext(CommandContext)!;
  return (
    <div className="flex items-center border-b border-gray-200 dark:border-gray-800 px-3">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4 shrink-0 opacity-50"><path d="m15.5 15.5 3.5 3.5"/><circle cx="11" cy="11" r="8"/></svg>
      <Input
        {...props}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none border-0 focus-visible:outline-none focus-visible:ring-0"
      />
    </div>
  );
};

const CommandList: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { searchTerm } = useContext(CommandContext)!;

    const emptyComponent = React.useMemo(() => 
        React.Children.toArray(children).find(c => React.isValidElement(c) && c.type === CommandEmpty)
    , [children]);

    let hasResults = false;

    const filterAndMapChildren = (nodes: React.ReactNode): React.ReactNode => {
        return React.Children.map(nodes, (node) => {
            if (!React.isValidElement(node)) return node;

            if (node.type === CommandEmpty) return null;

            if (node.type === CommandItem) {
                const isVisible = ((node.props as { value: string }).value || '').toLowerCase().includes(searchTerm.toLowerCase());
                if (isVisible) hasResults = true;
                return isVisible ? node : null;
            }

            if (node.type === CommandGroup) {
                const filteredChildren = filterAndMapChildren((node.props as { children: React.ReactNode }).children);
                if (React.Children.count(filteredChildren) > 0) {
                    return React.cloneElement(node, node.props, filteredChildren);
                }
                return null;
            }

            return node;
        });
    };

    const renderedChildren = filterAndMapChildren(children);

    return (
        <div className="max-h-[300px] overflow-y-auto overflow-x-hidden p-1">
            {hasResults ? renderedChildren : emptyComponent || null}
        </div>
    );
};

const CommandEmpty: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // This component is now rendered by CommandList when there are no results.
  return <div className="py-6 text-center text-sm">{children}</div>;
};

const CommandGroup: React.FC<{ heading?: string; children: React.ReactNode }> = ({ heading, children }) => {
  return (
    <div>
      {heading && <div className="px-2 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">{heading}</div>}
      {children}
    </div>
  );
};

const CommandItem = React.forwardRef<HTMLDivElement, { onSelect: () => void; children: React.ReactNode; className?: string; value: string }>(({ onSelect, children, className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      onClick={onSelect}
      className={`relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-gray-100 dark:hover:bg-gray-800 ${className || ''}`}
      {...props}
    >
      {children}
    </div>
  );
});
CommandItem.displayName = 'CommandItem';

const CommandSeparator: React.FC = () => (
    <div className="-mx-1 my-1 h-px bg-gray-200 dark:bg-gray-800" />
);


export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
};