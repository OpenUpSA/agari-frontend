import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
const addMonths = (date: Date, months: number) => {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + months);
  return newDate;
};
const isSameDay = (d1: Date, d2: Date) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
const isToday = (date: Date) => isSameDay(date, new Date());

export type CalendarProps = {
  mode?: 'single' | 'range';
  selected?: Date | { from?: Date; to?: Date };
  onSelect?: (date: any) => void;
  numberOfMonths?: number;
  defaultMonth?: Date;
  initialFocus?: boolean;
  className?: string;
  onClear?: () => void;
  isClearable?: boolean;
};

type CalendarMonthProps = {
  monthDate: Date;
  onDayClick: (day: Date) => void;
} & Omit<CalendarProps, 'onSelect' | 'numberOfMonths'>;

const CalendarMonth: React.FC<CalendarMonthProps> = ({ monthDate, mode, selected, onDayClick }) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  const days = Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1));
  const blanks = Array.from({ length: firstDay }, (_, i) => <div key={`blank-${i}`} />);

  return (
    <div className="p-6 space-y-4">
      <h3 className="text-sm font-medium text-center">
        {monthDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
      </h3>
      <div className="grid grid-cols-7 text-center text-sm text-gray-500 dark:text-gray-400 mb-2">
        <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
      </div>
      <div className="grid grid-cols-7 gap-2 text-sm">
        {blanks}
        {days.map(day => {
          const dayIsToday = isToday(day);
          let isSelected = false;
          let isRangeStart = false;
          let isRangeEnd = false;
          let isInRange = false;
          let isDisabled = false;

          if (mode === 'single' && selected instanceof Date) {
            isSelected = isSameDay(day, selected);
          } else if (mode === 'range' && selected && typeof selected === 'object' && !(selected instanceof Date)) {
            const { from, to } = selected as { from?: Date; to?: Date };
            if (from) isRangeStart = isSameDay(day, from);
            if (to) isRangeEnd = isSameDay(day, to);
            isSelected = isRangeStart || isRangeEnd;
            if (from && to && !isRangeStart && !isRangeEnd) {
              isInRange = day > from && day < to;
            }
          }
          
          const buttonClasses = [
            "h-9 w-9 p-0 font-normal relative rounded-md flex items-center justify-center",
            !isDisabled && "hover:bg-gray-100 dark:hover:bg-gray-800",
            dayIsToday ? 'border border-gray-900 dark:border-gray-50' : 'border border-transparent',
            isSelected ? 'bg-gray-900 text-gray-50 dark:bg-gray-50 dark:text-gray-900 hover:bg-gray-900 dark:hover:bg-gray-50' : '',
            isInRange ? 'bg-gray-100/50 dark:bg-gray-800/50 rounded-none' : '',
            isRangeStart ? 'rounded-r-none' : '',
            isRangeEnd ? 'rounded-l-none' : '',
            isDisabled ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed' : ''
          ].filter(Boolean).join(' ');

          return (
            <button key={day.toString()} onClick={() => !isDisabled && onDayClick(day)} className={buttonClasses}>
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(
  ({ className, mode = 'single', selected, onSelect, numberOfMonths = 1, defaultMonth, onClear, isClearable, ...props }, ref) => {
    const getInitialMonth = () => {
        if (mode === 'range' && selected && typeof selected === 'object' && 'from' in selected && selected.from) return selected.from;
        if (mode === 'single' && selected instanceof Date) return selected;
        return defaultMonth || new Date();
    }
    const [displayMonth, setDisplayMonth] = React.useState(getInitialMonth());

    const handleDayClick = (day: Date) => {
      if (!onSelect) return;
      if (mode === 'single') {
        onSelect(day);
      } else if (mode === 'range') {
        const range = (selected && typeof selected === 'object' && !(selected instanceof Date)) ? selected as { from?: Date; to?: Date } : { from: undefined, to: undefined };
        if (!range.from) {
          onSelect({ from: day, to: undefined });
        } else if (!range.to) {
          onSelect({ from: range.from > day ? day : range.from, to: range.from > day ? range.from : day });
        } else {
          onSelect({ from: day, to: undefined });
        }
      }
    };
    
    const monthsToRender = Array.from({ length: numberOfMonths }, (_, i) => addMonths(displayMonth, i));
    
    const months = Array.from({ length: 12 }, (_, i) => ({ value: i, label: new Date(2000, i).toLocaleString('default', { month: 'long' }) }));
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: currentYear - 1969 }, (_, i) => currentYear - i);

    const handleMonthChange = (monthValue: string) => {
        const newDate = new Date(displayMonth);
        newDate.setMonth(parseInt(monthValue, 10));
        setDisplayMonth(newDate);
    };

    const handleYearChange = (yearValue: string) => {
        const newDate = new Date(displayMonth);
        newDate.setFullYear(parseInt(yearValue, 10));
        setDisplayMonth(newDate);
    };

    return (
      <div ref={ref} className={`inline-block ${className}`} {...props}>
        <div className="flex justify-between items-center p-3">
            <div className="flex gap-2">
               <Select value={`${displayMonth.getMonth()}`} onValueChange={handleMonthChange}>
                   <SelectTrigger className="w-[140px] h-10 text-sm focus:ring-0 focus:ring-offset-0">
                       <SelectValue placeholder="Select month" />
                   </SelectTrigger>
                   <SelectContent>
                       {months.map(m => (
                           <SelectItem key={m.value} value={`${m.value}`}>{m.label}</SelectItem>
                       ))}
                   </SelectContent>
               </Select>
               <Select value={`${displayMonth.getFullYear()}`} onValueChange={handleYearChange}>
                   <SelectTrigger className="w-[100px] h-10 text-sm focus:ring-0 focus:ring-offset-0">
                       <SelectValue placeholder="Select year" />
                   </SelectTrigger>
                   <SelectContent className="max-h-60">
                       {years.map(y => (
                           <SelectItem key={y} value={`${y}`}>{y}</SelectItem>
                       ))}
                   </SelectContent>
               </Select>
           </div>
            <div className="space-x-1 flex items-center">
                {isClearable && onClear && (
                    <Button variant="ghost" size="sm" onClick={onClear} className="mr-1">
                        Clear
                    </Button>
                )}
                <Button variant="outline" size="icon" className="h-10 w-10" onClick={() => setDisplayMonth(addMonths(displayMonth, -numberOfMonths))}>
                    <ChevronLeft className="h-5 w-5" />
                </Button>
                 <Button variant="outline" size="icon" className="h-10 w-10" onClick={() => setDisplayMonth(addMonths(displayMonth, numberOfMonths))}>
                    <ChevronRight className="h-5 w-5" />
                </Button>
            </div>
        </div>
        <div className="flex">
        {monthsToRender.map((monthDate) => (
          <CalendarMonth
            key={monthDate.toString()}
            monthDate={monthDate}
            mode={mode}
            selected={selected}
            onDayClick={handleDayClick}
          />
        ))}
        </div>
      </div>
    );
  }
);
Calendar.displayName = 'Calendar';

export { Calendar };