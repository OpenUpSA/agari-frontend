import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BarGraphProps {
  data: number[];
  className?: string;
  startDate?: Date;
  endDate?: Date;
  isCurrentTimeframe?: boolean;
  onMonthClick?: (date: Date) => void;
  displayMonth?: Date;
  timeframe: 'monthly' | '12m';
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  isNextMonthDisabled?: boolean;
}

const formatDate = (date: Date): string => {
  return date.toLocaleString('en-US', { month: 'short', year: '2-digit' }).replace(' ', ' \'');
};

export const BarGraph: React.FC<BarGraphProps> = ({ 
  data, 
  className, 
  startDate, 
  endDate, 
  isCurrentTimeframe, 
  onMonthClick, 
  displayMonth, 
  timeframe, 
  onPrevMonth, 
  onNextMonth, 
  isNextMonthDisabled 
}) => {
  const [hoveredData, setHoveredData] = React.useState<{ date: string; value: string; x: number; y: number; } | null>(null);
  const maxVal = data.length > 0 ? Math.max(...data) : 1;
  const width = 120;
  const graphHeight = 40;
  const padding = 2;
  const effectiveWidth = width - padding * 2;
  
  const getMonthDateFromIndex = React.useCallback((index: number): Date | null => {
    if (!startDate) return null;
    const date = new Date(startDate);
    date.setMonth(date.getMonth() + index);
    return date;
  }, [startDate]);

  const plotPoints = React.useMemo(() => {
    if (data.length === 0) return [];
    const minVal = Math.min(...data);
    const range = maxVal - minVal;

    return data.map((d, i) => {
      const barWidth = effectiveWidth / data.length;
      const x = padding + (i * barWidth) + (barWidth / 2);
      const y = range === 0 
        ? graphHeight / 2 
        : graphHeight - ((d - minVal) / range) * (graphHeight - padding * 2) - padding;
      return { x, y };
    });
  }, [data, maxVal, effectiveWidth, graphHeight, padding]);

  const handleMouseMove = React.useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect || !startDate || data.length === 0) return;

    const mouseX = event.clientX - rect.left;
    const viewBoxX = (mouseX / rect.width) * width;
    
    const barWidth = effectiveWidth / data.length;
    const relativeX = viewBoxX - padding;
    const hoverIndex = Math.floor(relativeX / barWidth);
    const clampedIndex = Math.max(0, Math.min(data.length - 1, hoverIndex));

    if (clampedIndex >= 0 && clampedIndex < data.length) {
      const point = plotPoints[clampedIndex];
      const hoveredDate = getMonthDateFromIndex(clampedIndex);
      const hoveredValue = data[clampedIndex];

      if (hoveredDate && point) {
        setHoveredData({
          date: hoveredDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          value: hoveredValue.toLocaleString(),
          x: point.x,
          y: point.y,
        });
      }
    }
  }, [startDate, data, width, effectiveWidth, plotPoints, getMonthDateFromIndex]);

  const handleMouseLeave = React.useCallback(() => {
    setHoveredData(null);
  }, []);
  
  const showNavButtons = timeframe === 'monthly';

  const handlePrevMonthClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHoveredData(null);
    onPrevMonth?.();
  };
  
  const handleNextMonthClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHoveredData(null);
    onNextMonth?.();
  };
  
  return (
    <div className={`flex flex-col ${className || ''}`}>
      <div className="relative group flex-grow h-full" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        {showNavButtons && (
          <>
            <Button
              variant="outline"
              size="icon"
              className="absolute top-1/2 -translate-y-1/2 -left-8 z-10 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handlePrevMonthClick}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {!isNextMonthDisabled && (
              <Button
                variant="outline"
                size="icon"
                className="absolute top-1/2 -translate-y-1/2 -right-8 z-10 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={handleNextMonthClick}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </>
        )}
        <div className="flex-grow flex items-end justify-between gap-1 h-full">
          {data.map((value, index) => {
            const isLastBar = index === data.length - 1;
            const barHeight = maxVal > 0 ? (value / maxVal) * 100 : 0;
            
            const barDate = getMonthDateFromIndex(index);
            const isSelectedMonth = 
              timeframe === 'monthly' && 
              displayMonth && 
              barDate &&
              barDate.getFullYear() === displayMonth.getFullYear() &&
              barDate.getMonth() === displayMonth.getMonth();

            const isCurrentIncompleteMonth = isLastBar && isCurrentTimeframe;
            
            let barClasses = 'bg-slate-400 dark:bg-slate-500';

            if (isSelectedMonth && !isCurrentIncompleteMonth) {
              barClasses = 'bg-slate-800 dark:bg-slate-200';
            } else if (isCurrentIncompleteMonth) {
              barClasses = 'bg-slate-200 dark:bg-slate-700';
            }

            const containerClasses = [
              "flex-1 h-full flex items-end group transition-colors duration-150 cursor-pointer rounded-sm",
              "hover:bg-slate-100 dark:hover:bg-slate-800/50",
            ].filter(Boolean).join(" ");

            return (
              <div
                key={index}
                className={containerClasses}
                onClick={() => {
                  const monthDate = getMonthDateFromIndex(index);
                  if (monthDate && onMonthClick) {
                    onMonthClick(monthDate);
                  }
                }}
              >
                <div
                  className={`w-full rounded-sm ${barClasses}`}
                  style={{
                    height: value === 0 ? '1px' : `${barHeight}%`,
                    transition: 'height 0.3s ease-in-out',
                  }}
                />
              </div>
            );
          })}
        </div>
        {hoveredData && (
          <div
            className="absolute z-10 p-2 bg-white dark:bg-slate-900 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 text-xs pointer-events-none"
            style={{
              left: `${(hoveredData.x / width) * 100}%`,
              top: `${(hoveredData.y / graphHeight) * 100}%`,
              transform: `translate(-50%, -115%)`
            }}
          >
            <p className="font-semibold text-gray-900 dark:text-gray-50 whitespace-nowrap">{hoveredData.date}</p>
            <p className="text-gray-600 dark:text-gray-400">{hoveredData.value} cases</p>
          </div>
        )}
      </div>
      {(startDate && endDate) && (
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 pt-1 flex-shrink-0">
          <span>{formatDate(startDate)}</span>
          <span>{formatDate(endDate)}</span>
        </div>
      )}
    </div>
  );
};
