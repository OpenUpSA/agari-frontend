import * as React from 'react';

interface PathogenStatsCardProps {
  isolateCount: number;
  label: string;
  graphData: number[];
  graphStartDate: string;
  graphEndDate: string;
  isLoading?: boolean;
}

export function PathogenStatsCard({
  isolateCount,
  label,
  graphData,
  graphStartDate,
  graphEndDate,
  isLoading = false,
}: PathogenStatsCardProps) {
  const formatNumber = (num: number) => num.toLocaleString();
  
  const maxValue = Math.max(...graphData);
  const minValue = Math.min(...graphData);
  const range = maxValue - minValue || 1;

  const startDate = new Date(graphStartDate);
  const endDate = new Date(graphEndDate);
  const startLabel = startDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  const endLabel = endDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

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
    // <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 p-4">
    <>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{label}</p>
      <p className="text-3xl font-bold mb-4">{formatNumber(isolateCount)}</p>
      
      {/* Simple bar chart */}
      <div className="space-y-1">
        <div className="flex items-end justify-between h-20 gap-0.5">
          {graphData.map((value, index) => {
            const height = ((value - minValue) / range) * 100;
            return (
              <div
                key={index}
                className="flex-1 bg-slate-400 dark:bg-slate-500 rounded-t-sm"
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
    // </div>
  );
}