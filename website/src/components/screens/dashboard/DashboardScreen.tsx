import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { PathogenCard } from '@/components/dashboard/PathogenCard';
import { useDashboardData, type PathogenMonthlyCountries } from '@/hooks/useDashboardData';
import { pathogenService } from '@/services/pathogenService';
import { getAfricanCountries } from '@/utils/provinceUtils';

type Timeframe = 'monthly' | '12m';

const PATHOGEN_SLUGS: Record<string, string> = {
  Mpox: 'mpox',
  Cholera: 'cholera',
  'COVID-19': 'covid-19',
  'Klebsiella pneumoniae': 'klebsiella',
  'Malaria Human': 'malaria-human',
  'Malaria Vector': 'malaria-vector',
};

const slugify = (value: string): string =>
  PATHOGEN_SLUGS[value] ||
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') ||
  'pathogen';

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;
const sameMonth = (a: Date, b: Date) =>
  a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
const startOfMonthDate = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1));
const formatMonthLabel = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

export default function DashboardScreen() {
  const today = React.useMemo(() => new Date(), []);
  const [timeframe, setTimeframe] = React.useState<Timeframe>('12m');
  const [selectedCountry, setSelectedCountry] = React.useState<string | null>(null);
  const [displayMonth, setDisplayMonth] = React.useState<Date | null>(null);

  const dashboardQuery = useDashboardData();
  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  const aggData = React.useMemo(() => dashboardQuery.getAggDashData({ now: today }), [dashboardQuery, today]);
  const monthlyMonths = React.useMemo(
    () => aggData.months.filter((m) => m.month !== 0),
    [aggData.months]
  );
  const totalIndex = React.useMemo(
    () => aggData.months.findIndex((m) => m.month === 0),
    [aggData.months]
  );
  const monthIndexMap = React.useMemo(() => {
    const map = new Map<string, number>();
    monthlyMonths.forEach((m, idx) => map.set(monthKey(m.year, m.month), idx));
    return map;
  }, [monthlyMonths]);

  const latestMonthDate = React.useMemo(() => {
    const latest = monthlyMonths[monthlyMonths.length - 1];
    return latest ? startOfMonthDate(latest.year, latest.month) : today;
  }, [monthlyMonths, today]);

  React.useEffect(() => {
    if (!monthlyMonths.length) return;
    const currentKey = displayMonth
      ? monthKey(displayMonth.getUTCFullYear(), displayMonth.getUTCMonth() + 1)
      : null;
    if (!currentKey || !monthIndexMap.has(currentKey)) {
      const mostRecent = monthlyMonths[monthlyMonths.length - 1];
      setDisplayMonth(startOfMonthDate(mostRecent.year, mostRecent.month));
    }
  }, [displayMonth, monthIndexMap, monthlyMonths]);

  const handleTimeframeChange = (value: string) => {
    const newTimeframe = value as Timeframe;
    setTimeframe(newTimeframe);
    if (newTimeframe === '12m') {
      setDisplayMonth(latestMonthDate);
    }
  };

  const changeMonth = (offset: number) => {
    setDisplayMonth((current) => {
      if (!current) return current;
      const key = monthKey(current.getUTCFullYear(), current.getUTCMonth() + 1);
      const index = monthIndexMap.get(key);
      if (index === undefined) return current;
      const target = monthlyMonths[index + offset];
      if (!target) return current;
      return startOfMonthDate(target.year, target.month);
    });
  };

  const handlePrevMonth = () => changeMonth(-1);
  const handleNextMonth = () => changeMonth(1);
  const handleGoToToday = () => setDisplayMonth(latestMonthDate);

  const handleMonthClick = (date: Date) => {
    const key = monthKey(date.getUTCFullYear(), date.getUTCMonth() + 1);
    if (!monthIndexMap.has(key)) return;
    setTimeframe('monthly');
    setDisplayMonth(date);
  };

  const isCurrentMonthSelected =
    !!displayMonth && sameMonth(displayMonth, latestMonthDate);
  const isNextMonthDisabled = isCurrentMonthSelected || !monthlyMonths.length;

  const displayDateString =
    timeframe === 'monthly'
      ? isCurrentMonthSelected && displayMonth
        ? today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : displayMonth
        ? formatMonthLabel(displayMonth)
        : formatMonthLabel(latestMonthDate)
      : today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const areDateNavButtonsDisabled = timeframe !== 'monthly' || !monthlyMonths.length;

  const handleClearCountryFilter = () => {
    setSelectedCountry(null);
  };

  const pathogenNamesById = React.useMemo(() => {
    const map = new Map<string, string>();
    (pathogensQuery.data ?? []).forEach((p: any) => {
      if (p?.id && p?.name) {
        map.set(p.id, p.name);
      }
    });
    return map;
  }, [pathogensQuery.data]);

  const filteredCountry = selectedCountry && selectedCountry !== 'Africa' ? selectedCountry : null;

  const fallbackCountries = React.useMemo(() => getAfricanCountries(), []);

  const availableCountries = React.useMemo(() => {
    const countries = new Set<string>();
    Object.values(aggData.byPathogen).forEach((pathogenMonths) => {
      pathogenMonths.forEach((bucket) => {
        Object.keys(bucket.countries || {}).forEach((country) => {
          if (country) countries.add(country);
        });
      });
    });
    const fromData = Array.from(countries).sort();
    const baseList = fromData.length ? fromData : fallbackCountries.slice(1);
    return ['Africa', ...baseList];
  }, [aggData.byPathogen, fallbackCountries]);

  const buildBucketTotal = React.useCallback(
    (bucket?: PathogenMonthlyCountries) => {
      if (!bucket) return 0;
      return Object.entries(bucket.countries || {}).reduce((total, [country, count]) => {
        if (filteredCountry && country !== filteredCountry) return total;
        return total + (count ?? 0);
      }, 0);
    },
    [filteredCountry]
  );

  const buildTopCountries = React.useCallback(
    (bucket?: PathogenMonthlyCountries) => {
      if (!bucket) return [];
      const entries = Object.entries(bucket.countries || {}).filter(([, count]) => count > 0);
      return entries
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }));
    },
    []
  );

  const pathogenCards = React.useMemo(() => {
    if (!monthlyMonths.length) return [];

    const selectedKey = displayMonth
      ? monthKey(displayMonth.getUTCFullYear(), displayMonth.getUTCMonth() + 1)
      : monthKey(latestMonthDate.getUTCFullYear(), latestMonthDate.getUTCMonth() + 1);
    const selectedIndex = monthIndexMap.get(selectedKey) ?? monthlyMonths.length - 1;

    return Object.entries(aggData.byPathogen)
      .map(([pathogenId, buckets]) => {
        const monthlyBuckets = buckets.slice(0, monthlyMonths.length);
        const totalBucket = totalIndex >= 0 ? buckets[totalIndex] : undefined;
        const activeBucket =
          timeframe === 'monthly'
            ? monthlyBuckets[selectedIndex] ?? monthlyBuckets[monthlyBuckets.length - 1]
            : totalBucket ?? monthlyBuckets[monthlyBuckets.length - 1];

        const pathogenName = pathogenNamesById.get(pathogenId) ?? pathogenId;
        const slug = slugify(pathogenName);
        const graphStart = monthlyMonths[0]
          ? startOfMonthDate(monthlyMonths[0].year, monthlyMonths[0].month)
          : latestMonthDate;

        return {
          name: pathogenName,
          slug,
          newIsolates: buildBucketTotal(activeBucket),
          newIsolatesLabel:
            timeframe === 'monthly'
              ? `Isolates in ${formatMonthLabel(displayMonth ?? latestMonthDate)}`
              : 'New isolates in last 12 months',
          trend: null,
          trendPeriod: 'vs previous month',
          graphData: monthlyBuckets.map((bucket) => buildBucketTotal(bucket)),
          graphStartDate: graphStart.toISOString(),
          graphEndDate: today.toISOString(),
          topAffectedCountries: buildTopCountries(activeBucket),
          dominantLineages: [],
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [
    aggData.byPathogen,
    buildBucketTotal,
    buildTopCountries,
    displayMonth,
    latestMonthDate,
    monthIndexMap,
    monthlyMonths,
    pathogenNamesById,
    timeframe,
    today,
    totalIndex,
  ]);

  const loadingPlaceholders = React.useMemo(() => {
    const graphStart = monthlyMonths[0]
      ? startOfMonthDate(monthlyMonths[0].year, monthlyMonths[0].month)
      : today;
    return Array.from({ length: 6 }).map((_, idx) => ({
      name: `Loading ${idx + 1}`,
      slug: `loading-${idx}`,
      newIsolates: 0,
      newIsolatesLabel:
        timeframe === 'monthly'
          ? `Isolates in ${formatMonthLabel(displayMonth ?? latestMonthDate)}`
          : 'New isolates in last 12 months',
      trend: null,
      trendPeriod: 'vs previous month',
      graphData: monthlyMonths.map(() => 0),
      graphStartDate: graphStart.toISOString(),
      graphEndDate: today.toISOString(),
      topAffectedCountries: [],
      dominantLineages: [],
    }));
  }, [displayMonth, latestMonthDate, monthlyMonths, timeframe, today]);

  const isLoading = dashboardQuery.isLoading || pathogensQuery.isLoading;
  const cardsToRender = pathogenCards.length ? pathogenCards : loadingPlaceholders;
  const hasCurrentMonthData = monthlyMonths.length
    ? sameMonth(
        startOfMonthDate(
          monthlyMonths[monthlyMonths.length - 1].year,
          monthlyMonths[monthlyMonths.length - 1].month
        ),
        latestMonthDate
      )
    : false;

  return (
    <>
      {/* Header */}
      <div className="sm:sticky sm:top-16 z-30 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
                Dashboard
              </h1>
              {selectedCountry && selectedCountry !== 'Africa' && (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <button
                    onClick={handleClearCountryFilter}
                    className="text-green-600 hover:text-green-700 hover:underline"
                  >
                    Africa
                  </button>
                  <span className="text-gray-400">/</span>
                  <span className="text-gray-700 dark:text-gray-300">{selectedCountry}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1440px] mx-auto px-6 py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
          {/* Left Sidebar */}
          <div className="lg:sticky lg:top-41 lg:-mt-1 lg:w-[320px] lg:flex-shrink-0">
            <DashboardSidebar
              displayDateString={displayDateString}
              timeframe={timeframe}
              onTimeframeChange={handleTimeframeChange}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onGoToToday={handleGoToToday}
              areDateNavButtonsDisabled={areDateNavButtonsDisabled}
              isCurrentMonthSelected={isCurrentMonthSelected}
              isNextMonthDisabled={isNextMonthDisabled}
              selectedCountry={selectedCountry}
              onCountrySelect={setSelectedCountry}
              availableCountries={availableCountries}
              className=""
            />
          </div>

          {/* Pathogen Cards Grid */}
          <div className="flex-1">
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {cardsToRender.map((pathogenData) => (
                <PathogenCard
                  key={`${pathogenData.slug}-${pathogenData.name}`}
                  data={pathogenData}
                  timeframe={timeframe}
                  isCurrentTimeframe={hasCurrentMonthData}
                  isLoading={isLoading}
                  currentDate={today}
                  onMonthClick={handleMonthClick}
                  displayMonth={displayMonth ?? undefined}
                  onPrevMonth={handlePrevMonth}
                  onNextMonth={handleNextMonth}
                  isNextMonthDisabled={isNextMonthDisabled}
                  onCountrySelect={setSelectedCountry}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
