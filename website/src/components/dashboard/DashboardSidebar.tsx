import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DateControlCard } from '@/components/dashboard/DateControlCard';
import { countryCodes } from '@/data/countryCodes';

type Timeframe = 'monthly' | '12m';

interface DashboardSidebarProps {
  // Date control props
  displayDateString: string;
  timeframe: Timeframe;
  onTimeframeChange: (value: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
  areDateNavButtonsDisabled: boolean;
  isCurrentMonthSelected: boolean;
  isNextMonthDisabled: boolean;

  // Geographic filter props
  selectedCountry: string | null;
  onCountrySelect: (country: string | null) => void;
  availableCountries: string[];
  
  // Optional props
  showGeographicFilter?: boolean;
  className?: string;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  displayDateString,
  timeframe,
  onTimeframeChange,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
  areDateNavButtonsDisabled,
  isCurrentMonthSelected,
  isNextMonthDisabled,
  selectedCountry,
  onCountrySelect,
  availableCountries,
  showGeographicFilter = true,
  className = '',
}) => {
  const [isCountrySelectorOpen, setIsCountrySelectorOpen] = React.useState(false);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Date Control Card */}
      <DateControlCard
        displayDateString={displayDateString}
        timeframe={timeframe}
        onTimeframeChange={onTimeframeChange}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
        onGoToToday={onGoToToday}
        areDateNavButtonsDisabled={areDateNavButtonsDisabled}
        isCurrentMonthSelected={isCurrentMonthSelected}
        isNextMonthDisabled={isNextMonthDisabled}
      />

      {/* Geographic Filter */}
      {showGeographicFilter && (
        <Card className="max-w-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Geographic Filter</CardTitle>
            <CardDescription className="text-sm">
              Filter all pathogens by a specific country.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Popover open={isCountrySelectorOpen} onOpenChange={setIsCountrySelectorOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-10">
                  <span className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    {selectedCountry || 'Filter by country'}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Filter country..." />
                  <CommandList>
                    <CommandEmpty>No results found.</CommandEmpty>
                    <CommandGroup>
                      {availableCountries.map((country) => {
                        const isSelected = selectedCountry === country;
                        const code = countryCodes[country]?.toLowerCase();
                        return (
                          <CommandItem
                            key={country}
                            value={country}
                            onSelect={() => {
                              onCountrySelect(country);
                              setIsCountrySelectorOpen(false);
                            }}
                          >
                            <div className={`mr-2 flex h-4 w-4 items-center justify-center ${isSelected ? 'opacity-100' : 'opacity-0'}`}>
                              <Check className="h-4 w-4" />
                            </div>
                            {code && (
                              <img
                                loading="lazy"
                                width="20"
                                src={`https://flagcdn.com/w20/${code}.png`}
                                srcSet={`https://flagcdn.com/w40/${code}.png 2x`}
                                alt={`${country} flag`}
                                className="mr-2 h-auto"
                              />
                            )}
                            <span className="truncate">{country}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                    {selectedCountry && (
                      <>
                        <CommandSeparator />
                        <CommandGroup>
                          <CommandItem
                            value="clear-filter"
                            onSelect={() => {
                              onCountrySelect(null);
                              setIsCountrySelectorOpen(false);
                            }}
                            className="justify-center text-center"
                          >
                            Clear filter
                          </CommandItem>
                        </CommandGroup>
                      </>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </CardContent>
        </Card>
      )}
    </div>
  );
};