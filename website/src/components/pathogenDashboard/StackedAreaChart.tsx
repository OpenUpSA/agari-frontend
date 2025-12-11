import * as React from 'react'

interface StackedAreaChartProps {
  data: Array<Record<string, number | string>>
  categories: string[]
  colors: Record<string, string>
  className?: string
  startDate?: Date | null
  endDate?: Date | null
  currentDate?: Date | null
  onMonthClick?: (date: Date) => void
}

const formatDate = (date: Date): string => {
  return date.toLocaleString('en-US', { month: 'short', year: '2-digit' }).replace(' ', " '")
}

export const StackedAreaChart: React.FC<StackedAreaChartProps> = ({
  data,
  categories,
  colors,
  className,
  startDate,
  endDate,
  currentDate,
  onMonthClick,
}) => {
  const [hoveredData, setHoveredData] = React.useState<{
    date: string
    values: { name: string; value: number; percentage: number; color: string }[]
    x: number
    mouseY: number
  } | null>(null)
  const svgContainerRef = React.useRef<HTMLDivElement>(null)
  const [viewBox, setViewBox] = React.useState({ width: 500, height: 200 })

  React.useLayoutEffect(() => {
    const container = svgContainerRef.current
    if (!container) return

    const observer = new ResizeObserver(() => {
      const { width: containerWidth, height: containerHeight } = container.getBoundingClientRect()
      if (containerWidth > 0 && containerHeight > 0) {
        const designWidth = 500
        const designHeight = (containerHeight / containerWidth) * designWidth
        setViewBox({ width: designWidth, height: designHeight })
      }
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const { width, height } = viewBox
  const padding = { top: 10, right: 0, bottom: 20, left: 0 }

  const effectiveWidth = width - padding.left - padding.right
  const effectiveHeight = height - padding.top - padding.bottom

  const processedData = data.map((d) => {
    const total = categories.reduce((acc, cat) => acc + ((d[cat] as number) ?? 0), 0)
    const itemWithPercentages: Record<string, number | string> = { date: d.date }
    categories.forEach((cat) => {
      itemWithPercentages[cat] = total === 0 ? 0 : (((d[cat] as number) ?? 0) / total) * 100
    })
    return itemWithPercentages
  })

  const pointsByCategory: Record<string, { x: number; y0: number; y1: number }[]> = {}
  categories.forEach((cat) => (pointsByCategory[cat] = []))

  if (data.length > 1) {
    processedData.forEach((d, i) => {
      let y0Percentage = 0
      const x = padding.left + (i / (data.length - 1)) * effectiveWidth

      categories.forEach((category) => {
        const percentageValue = d[category] as number
        const y1Percentage = y0Percentage + percentageValue

        const scaledY0 = padding.top + effectiveHeight - (y0Percentage / 100) * effectiveHeight
        const scaledY1 = padding.top + effectiveHeight - (y1Percentage / 100) * effectiveHeight

        pointsByCategory[category].push({ x, y0: scaledY0, y1: scaledY1 })
        y0Percentage = y1Percentage
      })
    })
  }

  const paths = categories.map((category) => {
    const points = pointsByCategory[category]
    if (points.length < 2) return ''

    const topLinePoints = points.map((p) => `${p.x},${p.y1}`)
    const bottomLinePoints = [...points].reverse().map((p) => `${p.x},${p.y0}`)

    return `M ${topLinePoints.join(' L ')} L ${bottomLinePoints.join(' L ')} Z`
  })

  let currentDateLine = null
  if (currentDate && startDate && endDate && currentDate >= startDate && currentDate <= endDate) {
    const totalDuration = endDate.getTime() - startDate.getTime()
    if (totalDuration > 0) {
      const currentDatePosition = (currentDate.getTime() - startDate.getTime()) / totalDuration
      const xPos = padding.left + currentDatePosition * effectiveWidth

      currentDateLine = (
        <g>
          <line
            x1={xPos}
            y1={padding.top}
            x2={xPos}
            y2={height - padding.bottom}
            stroke="rgba(0, 0, 0, 0.4)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={xPos}
            y1={padding.top}
            x2={xPos}
            y2={height - padding.bottom}
            stroke="white"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )
    }
  }

  const getMonthDateFromIndex = React.useCallback(
    (index: number): Date | null => {
      if (!startDate) return null
      const date = new Date(startDate)
      date.setMonth(date.getMonth() + index)
      return date
    },
    [startDate]
  )

  const handleMouseMove = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!svgContainerRef.current || !startDate || data.length < 2) return

      const rect = svgContainerRef.current.getBoundingClientRect()
      const mouseX = event.clientX - rect.left
      const mouseY = event.clientY - rect.top
      const viewBoxX = (mouseX / rect.width) * width

      const relativeX = viewBoxX - padding.left
      const hoverIndex = Math.round((relativeX / effectiveWidth) * (data.length - 1))
      const clampedIndex = Math.max(0, Math.min(data.length - 1, hoverIndex))

      const hoveredItem = data[clampedIndex]
      if (!hoveredItem) return

      const hoveredDate = getMonthDateFromIndex(clampedIndex)
      if (!hoveredDate) return

      const total = categories.reduce((acc, cat) => acc + ((hoveredItem[cat] as number) ?? 0), 0)
      const values = categories
        .map((cat) => ({
          name: cat,
          value: (hoveredItem[cat] as number) ?? 0,
          percentage: total === 0 ? 0 : (((hoveredItem[cat] as number) ?? 0) / total) * 100,
          color: colors[cat],
        }))
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value)

      const xPos = padding.left + (clampedIndex / (data.length - 1)) * effectiveWidth

      setHoveredData({
        date: hoveredDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        values,
        x: xPos,
        mouseY: mouseY,
      })
    },
    [data, startDate, categories, colors, effectiveWidth, width, padding.left, getMonthDateFromIndex]
  )

  const handleMouseLeave = React.useCallback(() => {
    setHoveredData(null)
  }, [])

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!svgContainerRef.current || !startDate || data.length < 2 || !onMonthClick) return

      const rect = svgContainerRef.current.getBoundingClientRect()
      const mouseX = event.clientX - rect.left
      const viewBoxX = (mouseX / rect.width) * width

      const relativeX = viewBoxX - padding.left
      const clickIndex = Math.round((relativeX / effectiveWidth) * (data.length - 1))
      const clampedIndex = Math.max(0, Math.min(data.length - 1, clickIndex))

      const clickedDate = getMonthDateFromIndex(clampedIndex)
      if (clickedDate) {
        onMonthClick(clickedDate)
      }
    },
    [data, startDate, onMonthClick, width, padding.left, effectiveWidth, getMonthDateFromIndex]
  )

  return (
    <div className={`${className ?? ''} flex flex-col`}>
      <div
        ref={svgContainerRef}
        className={`relative w-full flex-1 ${onMonthClick ? 'cursor-pointer' : ''}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
          {paths.map((d, i) => (
            <path
              key={categories[i]}
              d={d}
              fill={colors[categories[i]] || '#ccc'}
              stroke={colors[categories[i]] || '#ccc'}
              strokeWidth="1"
            />
          ))}
          {currentDateLine}
          {hoveredData && (
            <line
              x1={hoveredData.x}
              y1={padding.top}
              x2={hoveredData.x}
              y2={height - padding.bottom}
              className="text-gray-600 dark:text-gray-300"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {hoveredData && (
          <div
            className="absolute z-10 p-3 bg-white dark:bg-slate-900 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 text-xs pointer-events-none w-48"
            style={{
              left: `${(hoveredData.x / width) * 100}%`,
              top: `${hoveredData.mouseY}px`,
              transform: hoveredData.mouseY < 120 ? 'translate(-50%, 24px)' : 'translate(-50%, -110%)',
            }}
          >
            <p className="font-semibold text-gray-900 dark:text-gray-50 mb-2">{hoveredData.date}</p>
            <div className="space-y-1">
              {hoveredData.values.map((item) => (
                <div key={item.name} className="flex justify-between items-center gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-gray-600 dark:text-gray-400 truncate" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                  <span className="font-medium text-gray-800 dark:text-gray-200 flex-shrink-0">
                    {item.value.toLocaleString()} ({item.percentage.toFixed(0)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {startDate && endDate && (
        <div className="flex flex-wrap justify-between text-xs text-gray-500 dark:text-gray-400 pt-1 flex-shrink-0">
          <span>{formatDate(startDate)}</span>
          <span>{formatDate(endDate)}</span>
        </div>
      )}
    </div>
  )
}
