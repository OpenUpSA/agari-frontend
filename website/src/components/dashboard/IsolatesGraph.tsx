import * as React from 'react';
import { ArrowUp, ArrowDown, ArrowRight } from 'lucide-react';
import { BarGraph } from './BarGraph';

interface PathogenDashboardData {
  name: string;
  slug: string;
  newIsolates: number;
  newIsolatesLabel: string;
  trend: number | null;
  trendPeriod: string;
  graphData: number[];
  graphStartDate: string;
  graphEndDate: string;
  topAffectedCountries: { name: string; count: number }[];
  topAffectedRegions?: { name: string; count: number }[];
  dominantLineages: { name: string; count: number }[];
  currentPeriodIsolates?: number;
  previousPeriodIsolates?: number;
}

interface IsolatesGraphProps {
  data: PathogenDashboardData;
  timeframe: 'monthly' | '12m';
  isCurrentTimeframe: boolean;
  isLoading?: boolean;
  currentDate?: Date;
  onMonthClick?: (date: Date) => void;
  displayMonth?: Date;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  isNextMonthDisabled?: boolean;
}

const formatNumber = (num: number) => {
  return num.toLocaleString();
};

const TrendIndicator: React.FC<{ 
  trend: number | null; 
  period: string; 
  current?: number; 
  previous?: number;
}> = ({ trend, period, current, previous }) => {
  if (trend === null || isNaN(trend)) return null;

  const isUp = trend > 0;
  const isDown = trend < 0;
  const colorClass = isUp 
    ? 'text-red-600 dark:text-red-400' 
    : isDown 
    ? 'text-green-600 dark:text-green-400' 
    : 'text-gray-500 dark:text-gray-400';
  const Icon = isUp ? ArrowUp : isDown ? ArrowDown : ArrowRight;
  
  return (
    <span className={`flex items-center text-sm font-semibold ${colorClass}`}>
      <Icon className="h-4 w-4 mr-1" />
      {Math.abs(trend).toFixed(1)}%
    </span>
  );
};

const SkeletonPlaceholder: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`bg-gray-200 dark:bg-gray-700 rounded animate-pulse ${className || ''}`}></div>
);

export const IsolatesGraph: React.FC<IsolatesGraphProps> = ({ 
  data, 
  timeframe, 
  isCurrentTimeframe, 
  isLoading = false, 
  currentDate, 
  onMonthClick, 
  displayMonth, 
  onPrevMonth, 
  onNextMonth, 
  isNextMonthDisabled
}) => {
  const isViewingPastMonth = displayMonth && currentDate &&
    (displayMonth.getFullYear() < currentDate.getFullYear() ||
    (displayMonth.getFullYear() === currentDate.getFullYear() && displayMonth.getMonth() < currentDate.getMonth()));

  const showTrend = timeframe === 'monthly' && isViewingPastMonth;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between items-center h-5">
          <p className="text-sm text-gray-500 dark:text-gray-400">{data.newIsolatesLabel}</p>
          {showTrend && !isLoading && (
            <TrendIndicator
              trend={data.trend}
              period={data.trendPeriod}
              current={data.currentPeriodIsolates}
              previous={data.previousPeriodIsolates}
            />
          )}
        </div>
        <div className="mt-1 h-9">
          {isLoading ? (
            <SkeletonPlaceholder className="h-full w-1/2" />
          ) : (
            <p className="text-3xl font-bold leading-9">{formatNumber(data.newIsolates)}</p>
          )}
        </div>
      </div>
      <div>
        <BarGraph
          data={data.graphData}
          className="mt-5 w-full h-20"
          startDate={new Date(data.graphStartDate)}
          endDate={new Date(data.graphEndDate)}
          isCurrentTimeframe={isCurrentTimeframe}
          onMonthClick={onMonthClick}
          displayMonth={displayMonth}
          timeframe={timeframe}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
          isNextMonthDisabled={isNextMonthDisabled}
        />
      </div>
    </div>
  );
};