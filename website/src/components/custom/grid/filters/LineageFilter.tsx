import * as React from 'react';
import { ChevronDown, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';

interface LineageFilterProps {
  lineages: string[];
  selectedLineages: Set<string>;
  onSelectedLineagesChange: (lineages: Set<string>) => void;
  icon?: React.ReactElement;
}

export function LineageFilter({
  lineages,
  selectedLineages,
  onSelectedLineagesChange,
  icon,
}: LineageFilterProps) {
  const handleSelect = (lineageName: string) => {
    const newSelection = new Set(selectedLineages);
    if (newSelection.has(lineageName)) {
      newSelection.delete(lineageName);
    } else {
      newSelection.add(lineageName);
    }
    onSelectedLineagesChange(newSelection);
  };

  const getButtonLabel = () => {
    if (selectedLineages.size === 1) {
      return Array.from(selectedLineages)[0];
    }
    if (selectedLineages.size > 1) {
      return `${selectedLineages.size} lineages selected`;
    }
    return 'Lineage Name';
  };

  const sortedLineages = React.useMemo(() => {
    return [...lineages].sort((a, b) => a.localeCompare(b));
  }, [lineages]);

  const displayIcon = icon || <GitBranch className="h-4 w-4" />;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="outline"
          size="sm"
          className="h-9 justify-start text-left font-normal"
        >
          <span className="mr-2">{displayIcon}</span>
          <span className="truncate pr-2">{getButtonLabel()}</span>
          <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[250px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Filter lineages..." />
          <CommandList>
            <CommandEmpty>No lineages found.</CommandEmpty>
            <CommandGroup>
              {sortedLineages.map((lineageName) => {
                const isSelected = selectedLineages.has(lineageName);
                return (
                  <CommandItem
                    key={lineageName}
                    value={lineageName}
                    onSelect={() => handleSelect(lineageName)}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleSelect(lineageName)}
                      className="mr-2"
                    />
                    <span className="truncate">{lineageName}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selectedLineages.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="Clear filters"
                    onSelect={() => onSelectedLineagesChange(new Set())}
                    className="justify-center text-center"
                  >
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}