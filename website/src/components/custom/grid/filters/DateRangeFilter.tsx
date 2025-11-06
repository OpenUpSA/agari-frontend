import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';

export interface DateRange {
  from: Date | undefined;
  to?: Date | undefined;
}

interface DateRangeFilterProps {
  label: string;
  value: DateRange | undefined;
  onChange: (v: DateRange | undefined) => void;
  className?: string;
  prefixIcon?: React.ReactNode;
}

const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  label,
  value,
  onChange,
  className,
  prefixIcon,
}) => {
  const displayText = value?.from ? (
    value.to ? (
      `${formatDate(value.from)} - ${formatDate(value.to)}`
    ) : (
      formatDate(value.from)
    )
  ) : label;

  return (
    <div className={className}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 justify-start text-left font-medium min-w-[140px] max-w-[280px]"
            title={displayText}
          >
            {prefixIcon ? (
              <span className="mr-2 shrink-0">{prefixIcon}</span>
            ) : (
              <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
            )}
            <span className="truncate pr-2">
              {displayText}
            </span>
            <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-max p-0" align="start">
          <Calendar
            mode="range"
            defaultMonth={value?.from}
            selected={value}
            onSelect={onChange}
            numberOfMonths={2}
            isClearable={!!value?.from}
            onClear={() => onChange(undefined)}
            className="rounded-md border"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};
