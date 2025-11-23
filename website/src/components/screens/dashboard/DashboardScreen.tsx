import * as React from 'react';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { PathogenCard } from '@/components/dashboard/PathogenCard';
import africaProvinces from '@/data/africa-provinces.json';

type Timeframe = 'monthly' | '12m';

const MOCK_TODAY = new Date('2025-08-15T12:00:00Z');

// MOCK DATA FOR NOW
const MOCK_PATHOGEN_DATA = [
  {
    name: 'Cholera',
    slug: 'cholera',
    newIsolates: 36432,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [2800, 3100, 2900, 2700, 2850, 2950, 2800, 3200, 4100, 4200, 3800, 3950, 3600],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'South Africa', count: 7051 },
      { name: 'Nigeria', count: 1018 },
      { name: 'Ghana', count: 976 },
    ],
    dominantLineages: [],
  },
  {
    name: 'COVID-19',
    slug: 'covid-19',
    newIsolates: 98635,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [7200, 7850, 8100, 7900, 8200, 8500, 8900, 8300, 8000, 8700, 9100, 8500, 7900],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'South Africa', count: 15403 },
      { name: 'Uganda', count: 15017 },
      { name: 'Nigeria', count: 13695 },
    ],
    dominantLineages: [],
  },
  {
    name: 'Klebsiella pneumoniae',
    slug: 'klebsiella',
    newIsolates: 32212,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [2400, 2600, 2700, 2800, 3000, 3100, 2900, 2800, 2700, 2650, 2700, 2800, 2650],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'South Africa', count: 8500 },
      { name: 'Kenya', count: 6200 },
      { name: 'Nigeria', count: 4800 },
    ],
    dominantLineages: [],
  },
  {
    name: 'Malaria Human',
    slug: 'malaria-human',
    newIsolates: 60538,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [5200, 4800, 4600, 4400, 4200, 4500, 4800, 5100, 5400, 5600, 5800, 6000, 6100],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'Nigeria', count: 18500 },
      { name: 'Uganda', count: 12400 },
      { name: 'Kenya', count: 10200 },
    ],
    dominantLineages: [],
  },
  {
    name: 'Malaria Vector',
    slug: 'malaria-vector',
    newIsolates: 45210,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [3800, 3600, 3400, 3200, 3100, 3300, 3500, 3700, 3900, 4100, 4300, 4500, 4700],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'Kenya', count: 14200 },
      { name: 'Uganda', count: 11800 },
      { name: 'Tanzania', count: 9600 },
    ],
    dominantLineages: [],
  },
  {
    name: 'Mpox',
    slug: 'mpox',
    newIsolates: 18945,
    newIsolatesLabel: 'New isolates in last 12 months',
    trend: null,
    trendPeriod: 'vs previous month',
    graphData: [1400, 1500, 1600, 1550, 1450, 1500, 1550, 1600, 1650, 1550, 1500, 1450, 1590],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
    topAffectedCountries: [
      { name: 'Nigeria', count: 6500 },
      { name: 'Democratic Republic of the Congo', count: 5200 },
      { name: 'Cameroon', count: 3100 },
    ],
    dominantLineages: [],
  },
];

// Helper function to get provinces for a selected country
const getProvincesForCountry = (country: string): string[] => {
  return africaProvinces[country as keyof typeof africaProvinces] || [];
};

export default function DashboardScreen() {
  const [timeframe, setTimeframe] = React.useState<Timeframe>('12m');
  const [selectedCountry, setSelectedCountry] = React.useState<string | null>(null);
  const [displayMonth, setDisplayMonth] = React.useState<Date>(() => new Date(MOCK_TODAY));

  const dashboardCountries = [
    'Africa', // Shows all countries
    'Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi',
    'Cameroon', 'Cape Verde', 'Central African Republic', 'Chad', 'Comoros',
    'Democratic Republic of the Congo', 'Republic of the Congo', 'Djibouti',
    'Egypt', 'Equatorial Guinea', 'Eritrea', 'Eswatini', 'Ethiopia',
    'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Guinea-Bissau',
    'Ivory Coast', 'Kenya', 'Lesotho', 'Liberia', 'Libya',
    'Madagascar', 'Malawi', 'Mali', 'Mauritania', 'Mauritius', 'Morocco', 'Mozambique',
    'Namibia', 'Niger', 'Nigeria', 'Rwanda',
    'São Tomé and Príncipe', 'Senegal', 'Seychelles', 'Sierra Leone', 'Somalia', 'South Africa',
    'South Sudan', 'Sudan', 'Tanzania', 'Togo', 'Tunisia', 'Uganda',
    'Zambia', 'Zimbabwe'
  ];

  const handleTimeframeChange = (value: string) => {
    const newTimeframe = value as Timeframe;
    setTimeframe(newTimeframe);
    if (newTimeframe === '12m') {
      setDisplayMonth(new Date(MOCK_TODAY));
    }
  };

  const handlePrevMonth = () => {
    setDisplayMonth(current => {
      const newDate = new Date(current);
      newDate.setMonth(newDate.getMonth() - 1);
      return newDate;
    });
  };

  const handleNextMonth = () => {
    setDisplayMonth(current => {
      const newDate = new Date(current);
      newDate.setMonth(newDate.getMonth() + 1);
      return newDate;
    });
  };

  const handleGoToToday = () => {
    setDisplayMonth(new Date(MOCK_TODAY));
  };

  const handleMonthClick = (date: Date) => {
    setTimeframe('monthly');
    setDisplayMonth(date);
  };

  const isCurrentMonthSelected = 
    displayMonth.getFullYear() === MOCK_TODAY.getFullYear() &&
    displayMonth.getMonth() === MOCK_TODAY.getMonth();

  const isNextMonthDisabled = isCurrentMonthSelected;

  const displayDateString = timeframe === 'monthly'
    ? isCurrentMonthSelected
      ? MOCK_TODAY.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : displayMonth.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
    : MOCK_TODAY.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const areDateNavButtonsDisabled = timeframe !== 'monthly';

  const handleClearCountryFilter = () => {
    setSelectedCountry(null);
  };

  // Filter pathogen data based on selected country
  const getFilteredPathogenData = () => {
    // No country selected OR "Africa" selected - show regular country data
    if (!selectedCountry || selectedCountry === 'Africa') {
      return MOCK_PATHOGEN_DATA;
    }

    // Specific country is selected - show province data for that country
    return MOCK_PATHOGEN_DATA.map(pathogen => {
      const provinces = getProvincesForCountry(selectedCountry);
      
      // TODO: Replace this with actual API call to get province data
      // Example: const provinceData = await fetchProvinceStats(selectedCountry, pathogen.slug, timeframe, displayMonth);
      // For now, generate mock province data
      const mockProvinceData = provinces.slice(0, 3).map((province) => ({
        name: province,
        count: Math.floor(Math.random() * 1000) + 100
      }));

      return {
        ...pathogen,
        topAffectedRegions: mockProvinceData, // This tells PathogenCard to show provinces
        topAffectedCountries: [], // Clear the country data
      };
    });
  };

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
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Sidebar */}
          <div className="lg:col-span-1 lg:sticky lg:top-44">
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
              availableCountries={dashboardCountries}
              className=""
            />
          </div>

          {/* Pathogen Cards Grid */}
          <div className="lg:col-span-3">
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {getFilteredPathogenData().map(pathogenData => {
                const graphEndDate = new Date(pathogenData.graphEndDate);
                const isGraphShowingCurrentData =
                  graphEndDate.getFullYear() === MOCK_TODAY.getFullYear() &&
                  graphEndDate.getMonth() === MOCK_TODAY.getMonth();

                return (
                  <PathogenCard
                    key={pathogenData.name}
                    data={pathogenData}
                    timeframe={timeframe}
                    isCurrentTimeframe={isGraphShowingCurrentData}
                    isLoading={false}
                    currentDate={MOCK_TODAY}
                    onMonthClick={handleMonthClick}
                    displayMonth={displayMonth}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    isNextMonthDisabled={isNextMonthDisabled}
                    onCountrySelect={setSelectedCountry}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}