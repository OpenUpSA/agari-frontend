import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { MapDisplayOptions } from "./MapDisplayOptions";
import type { MapDisplayOption } from './MapDisplayOptions';
import { PathogenStatsCard } from './PathogenStatsCard';
import { LocationFilter } from './LocationFilter';
import type { LocationState } from './LocationFilter';

type Timeframe = 'monthly' | '12m';

interface PathogenMapSidebarProps {
  // Date/Timeframe controls
  displayDateString: string;
  timeframe: Timeframe;
  onTimeframeChange: (value: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onPrevYear: () => void;
  onNextYear: () => void;
  onGoToToday: () => void;
  areDateNavButtonsDisabled: boolean;
  isNextMonthDisabled: boolean;
  isPrevMonthDisabled?: boolean;
  isNextYearDisabled?: boolean;
  isPrevYearDisabled?: boolean;
  displayMonth?: Date | null;
  isCurrentTimeframe?: boolean;
  
  // Pathogen stats
  pathogenName: string;
  isolateCount: number;
  isolateLabel: string;
  graphData: number[];
  graphStartDate: string;
  graphEndDate: string;
  
  // Map display
  mapDisplayOption: MapDisplayOption;
  onMapDisplayChange: (value: MapDisplayOption) => void;
  
  // Location filter
  currentLocation: LocationState;
  onLocationChange: (location: LocationState) => void;
  regionData?: { name: string; count: number }[];
  countryData?: { name: string; count: number }[];
  provinceData?: { name: string; count: number }[];
  
  // Download
  onDownload?: () => void;
  
  // Loading states
  isLoadingStats?: boolean;
  isLoadingLocation?: boolean;
  
  className?: string;
}

export function PathogenMapSidebar({
  displayDateString,
  timeframe,
  onTimeframeChange,
  onPrevMonth,
  onNextMonth,
  onPrevYear,
  onNextYear,
  onGoToToday,
  areDateNavButtonsDisabled,
  isNextMonthDisabled,
  isPrevMonthDisabled,
  isNextYearDisabled,
  isPrevYearDisabled,
  displayMonth,
  isCurrentTimeframe,
  pathogenName,
  isolateCount,
  isolateLabel,
  graphData,
  graphStartDate,
  graphEndDate,
  mapDisplayOption,
  onMapDisplayChange,
  currentLocation,
  onLocationChange,
  regionData,
  countryData,
  provinceData,
  onDownload,
  isLoadingStats = false,
  isLoadingLocation = false,
  className = '',
}: PathogenMapSidebarProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {/* Date/Timeframe Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">{displayDateString}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Timeframe Toggle */}
          <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => onTimeframeChange('12m')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                timeframe === '12m'
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-50 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50'
              }`}
            >
              12 months
            </button>
            <button
              onClick={() => onTimeframeChange('monthly')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                timeframe === 'monthly'
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-50 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50'
              }`}
            >
              Monthly
            </button>
          </div>

          {/* Date Navigation */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={onPrevYear}
              disabled={isPrevYearDisabled}
              className="h-10 w-10"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onPrevMonth}
              disabled={isPrevMonthDisabled || timeframe === '12m'}
              className="h-10 w-10"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={onGoToToday}
              disabled={false}
              className="flex-1"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onNextMonth}
              disabled={isNextMonthDisabled || timeframe === '12m'}
              className="h-10 w-10"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onNextYear}
              disabled={isNextYearDisabled}
              className="h-10 w-10"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Download Button */}
          {onDownload && (
            <Button
              variant="outline"
              onClick={onDownload}
              className="w-full"
            >
              <Download className="mr-2 h-4 w-4" />
              Download report
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Stats Card */}
      <Card>
        <CardContent className="p-6 pt-6">
          <PathogenStatsCard
            isolateCount={isolateCount}
            label={isolateLabel}
            graphData={graphData}
            graphStartDate={graphStartDate}
            graphEndDate={graphEndDate}
            timeframe={timeframe}
            displayMonth={displayMonth}
            isCurrentTimeframe={isCurrentTimeframe}
            isLoading={isLoadingStats}
          />
        </CardContent>
      </Card>

      {/* Map Display Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Map Display</CardTitle>
        </CardHeader>
        <CardContent>
          <MapDisplayOptions value={mapDisplayOption} onChange={onMapDisplayChange} />
        </CardContent>
      </Card>

      {mapDisplayOption === 'lineages' && false && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Lineage proportions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40 w-full rounded-lg border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">Lineage graph placeholder</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
              Lineage view will visualize lineage proportions over time. Placeholder shown while graph is under
              construction.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Location Filter Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Filter by Location</CardTitle>
        </CardHeader>
        <CardContent>
          <LocationFilter
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
            regionData={regionData}
            countryData={countryData}
            provinceData={provinceData}
            isLoading={isLoadingLocation}
          />
        </CardContent>
      </Card>
    </div>
  );
}
