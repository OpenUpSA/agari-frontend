import * as React from 'react'
import MapLibre, { Layer, Source, type LngLatBoundsLike, type MapProps, type MapRef } from 'react-map-gl/maplibre'
import { type FitBoundsOptions } from 'maplibre-gl'
import maplibregl from 'maplibre-gl'
import MapLibreWorker from 'maplibre-gl/dist/maplibre-gl-csp-worker.js?worker'
import 'maplibre-gl/dist/maplibre-gl.css'

// force MapLibre to use the bundled worker
;(maplibregl as any).workerClass = MapLibreWorker


type MapComponentProps = MapProps & {
  bounds?: LngLatBoundsLike | null
  fitBoundsOptions?: FitBoundsOptions
}

const MAP_SOURCES = {
  countries: '/maps/countries_africa.geojson',
  countriesLabels: '/maps/countries_labels.geojson',
  provinces: '/maps/provinces_filtered.geojson',
  provincesLabels: '/maps/provinces_labels.geojson',
  westernSahara: '/maps/western_sahara.geojson',
  lakes: '/maps/lakes.geojson',
  rivers: '/maps/rivers.geojson',
  restOfWorld: '/maps/rest_of_world.geojson',
}

// Simple map wrapper that can react to bounding box updates.
export const LibreMap = React.forwardRef<MapRef, MapComponentProps>(function Map(
  { bounds, fitBoundsOptions, initialViewState, ...props },
  ref
) {
  const innerRef = React.useRef<MapRef | null>(null)

  React.useImperativeHandle(ref, () => innerRef.current as MapRef)

  const handleRef = (instance: MapRef | null) => {
    innerRef.current = instance
    if (!ref) return
    if (typeof ref === 'function') {
      ref(instance)
    } else {
      ref.current = instance
    }
  }

  const defaultView = React.useMemo(
    () =>
      initialViewState ?? {
        longitude: 19.2,
        latitude: 1.1,
        zoom: 2,
      },
    [initialViewState]
  )

  const fitOptions = React.useMemo<FitBoundsOptions>(
    () => ({
      padding: 48,
      duration: 800,
      ...fitBoundsOptions,
    }),
    [fitBoundsOptions]
  )

  const animateToBounds = React.useCallback(
    (nextBounds: LngLatBoundsLike) => {
      const map = innerRef.current?.getMap?.()
      if (!map) return

      const { duration = 800, ...cameraBoundsOptions } = fitOptions
      const camera = map.cameraForBounds(nextBounds, cameraBoundsOptions)
      if (!camera) return

      map.flyTo({
        ...camera,
        duration,
        essential: true,
      })
    },
    [fitOptions]
  )

  React.useEffect(() => {
    if (bounds) {
      animateToBounds(bounds)
    }
  }, [animateToBounds, bounds])

  
  const [isDark, setIsDark] = React.useState(false)
  React.useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      // Safari 13 uses MediaQueryList without event type
      const matches = 'matches' in e ? (e as MediaQueryListEvent).matches : (e as MediaQueryList).matches
      setIsDark(!!matches)
    }
    if (mql) {
      setIsDark(mql.matches)
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handler as EventListener)
      } else {
        // @ts-ignore
        mql.addListener(handler)
      }
    }
    return () => {
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handler as EventListener)
        } else {
          // @ts-ignore
          mql.removeListener(handler)
        }
      }
    }
  }, [])

  const colors = React.useMemo(() => {
    if (isDark) {
      return {
        background: '#0b1020',
        water: '#1a3a5a',
        land: '#1e1e1e',
        restLand: '#141a22',
        boundary0: '#666666',
        restBoundary: '#3e4a58',
        boundary1: '#4d4d4d',
        text: '#e5e7eb',
        halo: '#000000',
      }
    }
    return {
      background: '#aadaff',
      water: '#aadaff',
      land: '#f5f5f5',
      restLand: '#eef2f7',
      boundary0: '#b8b8b8',
      restBoundary: '#cdd6e1',
      boundary1: '#cccccc',
      text: '#5f6368',
      halo: '#ffffff',
    }
  }, [isDark])

  // return <MapLibre ref={handleRef} mapStyle="https://demotiles.maplibre.org/style.json" initialViewState={defaultView} {...props} />
  return (
    <MapLibre ref={handleRef} mapStyle="/maps/style.json" initialViewState={defaultView} {...props}>
      {props.children}
      <Layer id="background" type="background" paint={{ 'background-color': colors.background }} />

      <Source id="countries" type="geojson" data={MAP_SOURCES.countries}>
        <Layer id="admin-0-fill" type="fill" paint={{ 'fill-color': colors.land }} />
        <Layer
          id="admin-0-boundary"
          type="line"
          layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          paint={{ 'line-color': colors.boundary0, 'line-width': 1 }}
        />
      </Source>

      <Source id="countries-rest" type="geojson" data={MAP_SOURCES.restOfWorld}>
        <Layer id="admin-0-fill-rest" type="fill" paint={{ 'fill-color': colors.land }} />
        {/* <Layer
          id="admin-0-boundary-rest"
          type="line"
          layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          paint={{ 'line-color': colors.restBoundary, 'line-width': 1 }}
        /> */}
      </Source>

      <Source id="lakes" type="geojson" data={MAP_SOURCES.lakes}>
        <Layer id="water-fill" type="fill" paint={{ 'fill-color': colors.water }} />
      </Source>

      <Source id="rivers" type="geojson" data={MAP_SOURCES.rivers}>
        <Layer id="water-line" type="line" paint={{ 'line-color': colors.water, 'line-width': 1 }} />
      </Source>

      <Source id="provinces" type="geojson" data={MAP_SOURCES.provinces}>
        <Layer
          id="admin-1-boundary"
          type="line"
          minzoom={3}
          layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          paint={{
            'line-color': colors.boundary1,
            'line-width': 0.8,
            'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0, 4, 0.2, 5, 0.6, 6, 1],
            'line-dasharray': [2, 2],
          }}
        />
      </Source>

      <Source id="western-sahara" type="geojson" data={MAP_SOURCES.westernSahara}>
        <Layer
          id="western-sahara-line"
          type="line"
          layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          paint={{ 'line-color': colors.boundary0, 'line-width': 1 }}
        />
      </Source>

      <Source id="countries_labels" type="geojson" data={MAP_SOURCES.countriesLabels}>
        <Layer
          id="country-label"
          type="symbol"
          minzoom={2}
          layout={{
            'text-field': '{label_name}',
            'text-font': ['Noto Sans Regular'],
            'text-size': 12,
            'text-transform': 'uppercase',
            'text-letter-spacing': 0.1,
            'text-allow-overlap': true,
            'text-ignore-placement': true,
          }}
          paint={{
            'text-color': colors.text,
            'text-halo-color': colors.halo,
            'text-halo-width': 1,
            'text-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0, 3, 1],
          }}
        />
      </Source>

      <Source id="provinces_labels" type="geojson" data={MAP_SOURCES.provincesLabels}>
        <Layer
          id="province-label"
          type="symbol"
          minzoom={4.5} 
          layout={{
            'text-field': '{name}',
            'text-font': ['Noto Sans Regular'],
            'text-size': 10,
          }}
          paint={{ 'text-color': colors.text, 'text-halo-color': colors.halo, 'text-halo-width': 1 }}
        />
      </Source>
    </MapLibre>
  )
  })
