import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';

type Timeframe = 'monthly' | '12m';

interface DateControlCardProps {
  displayDateString: string;
  timeframe: Timeframe;
  onTimeframeChange: (value: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
  areDateNavButtonsDisabled: boolean;
  isCurrentMonthSelected: boolean;
  isNextMonthDisabled: boolean;
}

export const DateControlCard: React.FC<DateControlCardProps> = ({
  displayDateString,
  timeframe,
  onTimeframeChange,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
  areDateNavButtonsDisabled,
  isCurrentMonthSelected,
  isNextMonthDisabled,
}) => {
  return (
    <Card className="max-w-xs">
      <CardContent className="px-4 pt-6 pb-4 space-y-4">
        <h2 className="text-left text-xl font-semibold text-gray-900 dark:text-gray-100">{displayDateString}</h2>
        <Tabs value={timeframe} onValueChange={onTimeframeChange} defaultValue="12m">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="12m">12 months</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={onPrevMonth} className="h-9 w-9 rounded-xl flex-shrink-0" disabled={areDateNavButtonsDisabled}>
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous month</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onGoToToday} className="h-9 px-3 rounded-xl text-xs flex-grow" disabled={areDateNavButtonsDisabled || isCurrentMonthSelected}>
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={onNextMonth} disabled={areDateNavButtonsDisabled || isNextMonthDisabled} className="h-9 w-9 rounded-xl flex-shrink-0">
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next month</span>
            </Button>
          </div>
          <Button variant="outline" size="sm" className="h-9 w-full mt-4">
            <Download className="mr-2 h-4 w-4" />
            Download report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};