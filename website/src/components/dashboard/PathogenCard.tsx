import * as React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { IsolatesGraph } from './IsolatesGraph';
import { countryCodes } from '@/data/countryCodes';

// THIS IS A PLACEHOLDERR TYPE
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

interface PathogenCardProps {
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
  showTopLocations?: boolean;
  showViewDashboardButton?: boolean;
  showTitle?: boolean;
  onCountrySelect?: (country: string) => void;
}

const formatNumber = (num: number) => {
  return num.toLocaleString();
};

const SkeletonPlaceholder: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`bg-gray-200 dark:bg-gray-700 rounded animate-pulse ${className || ''}`}></div>
);

export const PathogenCard: React.FC<PathogenCardProps> = ({ 
  data, 
  timeframe, 
  isCurrentTimeframe, 
  isLoading = false, 
  currentDate, 
  onMonthClick, 
  displayMonth, 
  onPrevMonth, 
  onNextMonth, 
  isNextMonthDisabled,
  showTopLocations = true,
  showViewDashboardButton = true,
  showTitle = true,
  onCountrySelect,
}) => {
  const navigate = useNavigate();

  const handleViewMap = () => {
    navigate({
      to: '/pathogen/$pathogenSlug',
      params: { pathogenSlug: data.slug },
      search: { tab: 'map' }
    });
  };

  const handleViewTable = () => {
    navigate({
      to: '/pathogen/$pathogenSlug',
      params: { pathogenSlug: data.slug },
      search: { tab: 'samples' }
    });
  };
  
  const handleCountryClick = (countryName: string) => {
    if (onCountrySelect) {
      onCountrySelect(countryName);
      return;
    }
    const params = new URLSearchParams();
    params.set('country', countryName);
    if (timeframe === 'monthly' && displayMonth) {
      params.set('timeframe', 'monthly');
      const year = displayMonth.getFullYear();
      const month = (displayMonth.getMonth() + 1).toString().padStart(2, '0');
      params.set('month', `${year}-${month}`);
    }
    window.location.hash = `/${data.slug}?${params.toString()}`;
  };

  const topLocations = data.topAffectedRegions || data.topAffectedCountries;
  const topLocationsTitle = 'Most submitted isolates';

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            {showTitle && <CardTitle>{data.name}</CardTitle>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <IsolatesGraph
          data={data}
          timeframe={timeframe}
          isCurrentTimeframe={isCurrentTimeframe}
          isLoading={isLoading}
          currentDate={currentDate}
          onMonthClick={onMonthClick}
          displayMonth={displayMonth}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
          isNextMonthDisabled={isNextMonthDisabled}
        />
        <div className="grid grid-cols-1 gap-4 text-sm">
          {showTopLocations && (
            <div>
              <p className="font-semibold mb-2">{topLocationsTitle}</p>
              <div>
                {isLoading ? (
                  <div className="space-y-2">
                    <SkeletonPlaceholder className="h-5 w-full" />
                    <SkeletonPlaceholder className="h-5 w-full" />
                    <SkeletonPlaceholder className="h-5 w-full" />
                  </div>
                ) : topLocations.length > 0 ? (
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    {topLocations.map(c => {
                      const isRegion = !!data.topAffectedRegions;
                      const code = !isRegion ? countryCodes[c.name]?.toLowerCase() : undefined;
                      
                      const content = (
                        <div className="flex items-center justify-between gap-2 w-full p-1">
                          <div className="flex items-center gap-2 truncate">
                            {!isRegion && (
                              code ? (
                                <img
                                  loading="lazy"
                                  width="20"
                                  src={`https://flagcdn.com/w20/${code}.png`}
                                  srcSet={`https://flagcdn.com/w40/${code}.png 2x`}
                                  alt={`${c.name} flag`}
                                  className="h-auto"
                                />
                              ) : (
                                <div className="w-5 h-3.5 bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
                              )
                            )}
                            <span className="truncate">{c.name}</span>
                          </div>
                          <span className="font-medium text-gray-800 dark:text-gray-200 flex-shrink-0">
                            {formatNumber(c.count)}
                          </span>
                        </div>
                      );

                      if (isRegion) {
                        return <div key={c.name}>{content}</div>;
                      }

                      return (
                        <button
                          key={c.name}
                          className="w-full text-left rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
                          onClick={() => handleCountryClick(c.name)}
                        >
                          {content}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No recent data</p>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
      {showViewDashboardButton && (
        <CardFooter className="pt-4">
          <div className="w-full grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={handleViewMap}>Map</Button>
            <Button variant="outline" size="sm" onClick={handleViewTable}>Table</Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
};
