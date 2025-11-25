import * as React from 'react';

type Timeframe = 'monthly' | '12m';

interface PathogenStatsCardProps {
  isolateCount: number;
  label: string;
  graphData: number[];
  graphStartDate: string;
  graphEndDate: string;
  timeframe: Timeframe;
  displayMonth?: Date | null;
  isCurrentTimeframe?: boolean;
  isLoading?: boolean;
}

export function PathogenStatsCard({
  isolateCount,
  label,
  graphData,
  graphStartDate,
  graphEndDate,
  timeframe,
  displayMonth,
  isCurrentTimeframe = false,
  isLoading = false,
}: PathogenStatsCardProps) {
  const formatNumber = (num: number) => num.toLocaleString();

  const hasData = graphData.length > 0;
  const maxValue = hasData ? Math.max(...graphData) : 0;
  const minValue = hasData ? Math.min(...graphData) : 0;
  const range = maxValue - minValue || 1;

  const startDate = React.useMemo(() => new Date(graphStartDate), [graphStartDate]);
  const endDate = React.useMemo(() => new Date(graphEndDate), [graphEndDate]);
  const startLabel = startDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  const endLabel = endDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

  const getMonthDateFromIndex = React.useCallback(
    (index: number) => {
      const date = new Date(startDate);
      date.setMonth(date.getMonth() + index);
      return date;
    },
    [startDate]
  );

  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 p-4">
        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2" />
        <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-4" />
        <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{label}</p>
      <p className="text-3xl font-bold mb-4">{formatNumber(isolateCount)}</p>
      
      {/* Simple bar chart */}
      <div className="space-y-1">
        <div className="flex items-end justify-between h-20 gap-0.5">
          {graphData.map((value, index) => {
            const height = ((value - minValue) / range) * 100;

            const barDate = getMonthDateFromIndex(index);
            const isSelectedMonth =
              timeframe === 'monthly' &&
              !!displayMonth &&
              barDate.getFullYear() === displayMonth.getFullYear() &&
              barDate.getMonth() === displayMonth.getMonth();

            const isLastBar = index === graphData.length - 1;
            const isCurrentIncompleteMonth = isLastBar && isCurrentTimeframe;

            let barClasses = 'flex-1 bg-slate-400 dark:bg-slate-500 rounded-t-sm';
            if (isSelectedMonth && !isCurrentIncompleteMonth) {
              barClasses = 'flex-1 bg-slate-800 dark:bg-slate-200 rounded-t-sm';
            } else if (isCurrentIncompleteMonth) {
              barClasses = 'flex-1 bg-slate-200 dark:bg-slate-700 rounded-t-sm';
            }

            return (
              <div
                key={index}
                className={barClasses}
                style={{ height: `${height}%` }}
                title={`${value} isolates`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{startLabel}</span>
          <span>{endLabel}</span>
        </div>
      </div>
    </>
  );
}
