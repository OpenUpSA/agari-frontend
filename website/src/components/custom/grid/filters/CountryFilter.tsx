import * as React from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { countryNames, countryCodes } from '@/data/countryCodes';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';

interface CountryFilterProps {
  countries: string[];
  selectedCountries: Set<string>;
  onSelectedCountriesChange: (countries: Set<string>) => void;
  icon?: React.ReactElement;
}

export function CountryFilter({
  countries,
  selectedCountries,
  onSelectedCountriesChange,
  icon,
}: CountryFilterProps) {
  const formatCountryName = (countryName: string) => {
    return countryName.replace(/_/g, ' ');
  };

  const handleSelect = (countryName: string) => {
    const newSelection = new Set(selectedCountries);
    if (newSelection.has(countryName)) {
      newSelection.delete(countryName);
    } else {
      newSelection.add(countryName);
    }
    onSelectedCountriesChange(newSelection);
  };

  const getButtonLabel = () => {
    if (selectedCountries.size === 1) {
      const selectedCountry = Array.from(selectedCountries)[0];
      return formatCountryName(selectedCountry);
    }
    if (selectedCountries.size > 1) {
      return `${selectedCountries.size} countries selected`;
    }
    return 'Country';
  };

  const displayIcon = icon || <Globe className="h-4 w-4" />;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="outline"
          size="sm"
          className="justify-start text-left font-normal"
        >
          <span className="mr-2">{displayIcon}</span>
          <span className="truncate pr-2">{getButtonLabel()}</span>
          <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Filter country..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {countries.map((countryName) => {
                const isSelected = selectedCountries.has(countryName);
                const countryCode = countryCodes[countryName];
                return (
                  <CommandItem
                    key={countryName}
                    value={countryName}
                    onSelect={() => handleSelect(countryName)}
                    className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleSelect(countryName)}
                      className="peer relative flex h-4 w-4 shrink-0 items-center justify-center rounded-none border border-green-800 dark:border-green-700 ring-offset-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 bg-transparent mr-2"
                    />
                    {countryCode && (
                      <img
                        loading="lazy"
                        width="20"
                        src={`https://flagcdn.com/w20/${countryCode.toLowerCase()}.png`}
                        srcSet={`https://flagcdn.com/w40/${countryCode.toLowerCase()}.png 2x`}
                        alt={`${countryName} flag`}
                        className="mr-2 h-auto"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <span className="text-sm truncate">{formatCountryName(countryName)}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selectedCountries.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="Clear filters"
                    onSelect={() => onSelectedCountriesChange(new Set())}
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

