import * as React from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { countryCodes } from '@/data/countryCodes';
import africaProvinces from '@/data/africa-provinces.json';

// African regions and their countries
const AFRICAN_REGIONS: Record<string, string[]> = {
  'East Africa': [
    'Burundi', 'Comoros', 'Djibouti', 'Eritrea', 'Ethiopia',
    'Kenya', 'Madagascar', 'Mauritius', 'Rwanda', 'Seychelles',
    'Somalia', 'South Sudan', 'Sudan', 'Tanzania', 'Uganda'
  ],
  'West Africa': [
    'Benin', 'Burkina Faso', 'Cape Verde', 'Ivory Coast', 'Gambia',
    'Ghana', 'Guinea', 'Guinea-Bissau', 'Liberia', 'Mali',
    'Mauritania', 'Niger', 'Nigeria', 'Senegal', 'Sierra Leone',
    'Togo'
  ],
  'Central Africa': [
    'Angola', 'Cameroon', 'Central African Republic', 'Chad',
    'Democratic Republic of the Congo', 'Republic of the Congo',
    'Equatorial Guinea', 'Gabon', 'São Tomé and Príncipe'
  ],
  'Southern Africa': [
    'Botswana', 'Eswatini', 'Lesotho', 'Malawi', 'Mozambique',
    'Namibia', 'South Africa', 'Zambia', 'Zimbabwe'
  ],
  'North Africa': [
    'Algeria', 'Egypt', 'Libya', 'Morocco', 'Tunisia'
  ]
};

export type LocationLevel = 'africa' | 'region' | 'country' | 'province';

export interface LocationState {
  level: LocationLevel;
  region?: string;
  country?: string;
  province?: string;
}

interface LocationData {
  name: string;
  count: number;
}

interface LocationFilterProps {
  currentLocation: LocationState;
  onLocationChange: (location: LocationState) => void;
  regionData?: LocationData[];
  countryData?: LocationData[];
  provinceData?: LocationData[];
  isLoading?: boolean;
}

export function LocationFilter({
  currentLocation,
  onLocationChange,
  regionData = [],
  countryData = [],
  provinceData = [],
  isLoading = false,
}: LocationFilterProps) {
  const [searchQuery, setSearchQuery] = React.useState('');

  const handleRegionClick = (regionName: string) => {
    onLocationChange({
      level: 'region',
      region: regionName,
    });
    setSearchQuery(''); // Clear search when changing location
  };

  const handleCountryClick = (countryName: string) => {
    onLocationChange({
      level: 'country',
      region: currentLocation.region,
      country: countryName,
    });
  };

  const handleProvinceClick = (provinceName: string) => {
    onLocationChange({
      level: 'province',
      region: currentLocation.region,
      country: currentLocation.country,
      province: provinceName,
    });
  };

  const handleBackToAfrica = () => {
    onLocationChange({ level: 'africa' });
    setSearchQuery('');
  };

  const handleBackToRegion = () => {
    onLocationChange({
      level: 'region',
      region: currentLocation.region,
    });
    setSearchQuery('');
  };

  // Filter data based on search query
  const filterData = (data: LocationData[]) => {
    if (!searchQuery) return data;
    return data.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  // Sort region data by count (descending)
  const sortedRegionData = React.useMemo(() => {
    return [...regionData].sort((a, b) => b.count - a.count);
  }, [regionData]);

  // Sort country data by count (descending)
  const sortedCountryData = React.useMemo(() => {
    return [...countryData].sort((a, b) => b.count - a.count);
  }, [countryData]);

  // Sort province data by count (descending)
  const sortedProvinceData = React.useMemo(() => {
    return [...provinceData].sort((a, b) => b.count - a.count);
  }, [provinceData]);

  const formatNumber = (num: number) => num.toLocaleString();

  const getBreadcrumb = () => {
    const parts = ['Africa'];
    if (currentLocation.region) parts.push(currentLocation.region);
    if (currentLocation.country) parts.push(currentLocation.country);
    if (currentLocation.province) parts.push(currentLocation.province);
    return parts;
  };

  const breadcrumbParts = getBreadcrumb();

  return (
    <div className="space-y-3">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm flex-wrap">
        {breadcrumbParts.map((part, index) => (
          <React.Fragment key={part}>
            {index > 0 && <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />}
            {index === breadcrumbParts.length - 1 ? (
              <span className="text-gray-900 dark:text-gray-100 font-medium">{part}</span>
            ) : (
              <button
                onClick={() => {
                  if (index === 0) handleBackToAfrica();
                  else if (index === 1) handleBackToRegion();
                }}
                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:underline"
              >
                {part}
              </button>
            )}
          </React.Fragment>
        ))}
      </div>
      
      {/* Divider line under breadcrumb */}
      <div className="border-b border-gray-200 dark:border-gray-700"></div>

      {/* Search box - only show when viewing countries */}
      {currentLocation.level === 'region' && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search countries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Data list */}
      {!isLoading && (
        <div className="space-y-0">
          {/* Show regions when at Africa level - SORTED BY COUNT */}
          {currentLocation.level === 'africa' &&
            sortedRegionData.map((region) => (
              <button
                key={region.name}
                onClick={() => handleRegionClick(region.name)}
                className="w-full flex items-center justify-between px-1 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-left transition-colors"
              >
                <span className="text-sm text-gray-700 dark:text-gray-300">{region.name}</span>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {formatNumber(region.count)}
                </span>
              </button>
            ))}

          {/* Show countries when at region level - SORTED BY COUNT */}
          {currentLocation.level === 'region' &&
            filterData(sortedCountryData).map((country) => {
              const code = countryCodes[country.name]?.toLowerCase();
              return (
                <button
                  key={country.name}
                  onClick={() => handleCountryClick(country.name)}
                  className="w-full flex items-center justify-between px-1 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-left transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {code ? (
                      <img
                        loading="lazy"
                        width="20"
                        src={`https://flagcdn.com/w20/${code}.png`}
                        srcSet={`https://flagcdn.com/w40/${code}.png 2x`}
                        alt={`${country.name} flag`}
                        className="h-auto rounded-sm flex-shrink-0"
                      />
                    ) : (
                      <div className="w-5 h-3.5 bg-gray-200 dark:bg-gray-700 flex-shrink-0 rounded-sm" />
                    )}
                    <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                      {country.name}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400 ml-2">
                    {formatNumber(country.count)}
                  </span>
                </button>
              );
            })}

          {/* Show provinces when at country level - SORTED BY COUNT */}
          {currentLocation.level === 'country' &&
            sortedProvinceData.map((province) => (
              <button
                key={province.name}
                onClick={() => handleProvinceClick(province.name)}
                className="w-full flex items-center justify-between px-1 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-left transition-colors"
              >
                <span className="text-sm text-gray-700 dark:text-gray-300">{province.name}</span>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {formatNumber(province.count)}
                </span>
              </button>
            ))}

          {/* Province detail view */}
          {currentLocation.level === 'province' && currentLocation.province && (
            <div className="px-1 py-4 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Displaying data for {currentLocation.province}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!isLoading &&
        ((currentLocation.level === 'africa' && regionData.length === 0) ||
          (currentLocation.level === 'region' && countryData.length === 0) ||
          (currentLocation.level === 'country' && provinceData.length === 0)) && (
          <p className="text-sm text-center py-4 text-gray-500 dark:text-gray-400">
            No data available
          </p>
        )}
    </div>
  );
}

// Helper function to get countries for a region
export function getCountriesInRegion(regionName: string): string[] {
  return AFRICAN_REGIONS[regionName] || [];
}

// Helper function to get provinces for a country
export function getProvincesForCountry(countryName: string): string[] {
  return africaProvinces[countryName as keyof typeof africaProvinces] || [];
}

// Helper function to get region for a country
export function getRegionForCountry(countryName: string): string | null {
  for (const [region, countries] of Object.entries(AFRICAN_REGIONS)) {
    if (countries.includes(countryName)) {
      return region;
    }
  }
  return null;
}