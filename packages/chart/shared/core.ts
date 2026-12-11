import type {
  ChartRow, ChartValue, NormalizedChartData, NovaChartConfig, NovaChartData,
  NovaBuiltinChartType, NovaChartExtend, NovaChartPalette, NovaChartTheme, NovaChartType, NovaReferenceLine, NovaReferenceTone, NovaStatus, NovaValueFormat,
} from './types'

type Option = Record<string, any>
type ChartFamily = 'cartesian' | 'pie' | 'gauge' | 'xy' | 'custom'
export interface ChartTypeInfo { family: ChartFamily; stacked?: boolean; percent?: boolean; range?: boolean }

/** 색약 검증(인접 계열 CVD ΔE·일반 시야 하한)을 통과한 순서. 순서 자체가 안전 장치이므로 바꾸지 않는다. */
export const chartPalettes: Record<NovaChartPalette, { label: string; light: string[]; dark: string[]; maxSeries: number; note?: string }> = {
  default: {
    label: '기본',
    light: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'],
    dark: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'],
    maxSeries: 8,
  },
  nova: {
    label: 'NOVA',
    light: ['#6250d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#2a78d6', '#e34948'],
    dark: ['#9085e9', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#3987e5', '#e66767'],
    maxSeries: 8,
  },
  warm: {
    label: '웜',
    light: ['#eb6834', '#2a78d6', '#eda100', '#6250d6', '#1baf7a', '#e34948', '#008300', '#e87ba4'],
    dark: ['#d95926', '#3987e5', '#c98500', '#9085e9', '#199e70', '#e66767', '#0ca30c', '#d55181'],
    maxSeries: 8,
    note: '일부 인접 색의 색약 구분이 낮아 무늬(접근성) 또는 값 표시와 함께 쓰는 것을 권장합니다.',
  },
  mono: {
    label: '단색',
    light: ['#6da7ec', '#3987e5', '#1c5cab', '#0d366b'],
    dark: ['#cde2fb', '#86b6ef', '#3987e5', '#1c5cab'],
    maxSeries: 4,
    note: '순서가 있는 4개 이하 항목에만 사용합니다.',
  },
}

export const chartTypeInfo: Record<NovaBuiltinChartType, ChartTypeInfo> = {
  line: { family: 'cartesian' }, spline: { family: 'cartesian' }, step: { family: 'cartesian' },
  area: { family: 'cartesian' }, 'area-range': { family: 'cartesian', range: true },
  'stack-area': { family: 'cartesian', stacked: true }, 'stack-area-100': { family: 'cartesian', stacked: true, percent: true },
  bar: { family: 'cartesian' }, 'bar-range': { family: 'cartesian', range: true },
  'stack-bar': { family: 'cartesian', stacked: true }, 'stack-bar-100': { family: 'cartesian', stacked: true, percent: true },
  pie: { family: 'pie' }, donut: { family: 'pie' }, gauge: { family: 'gauge' },
  scatter: { family: 'xy' }, bubble: { family: 'xy' },
}

function toNumber(value: ChartValue | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''))
  return Number.isFinite(number) ? number : null
}

function tableToRows(header: ChartValue[], body: ChartValue[][]): ChartRow[] {
  const names = header.map((cell, index) => String(cell ?? `열${index + 1}`))
  if (new Set(names).size !== names.length) throw new Error('데이터 헤더 이름이 중복되었습니다.')
  return body.map(line => Object.fromEntries(names.map((name, index) => [name, line[index] ?? null])))
}

/** json·rows·columns 입력을 분류 + 계열 배열로 정규화한다. 숫자가 아닌 값은 null(결측)로 둔다. */
export function normalizeChartData(data: NovaChartData, names: Record<string, string> = {}): NormalizedChartData {
  let rows: ChartRow[]
  let header: string[]
  if (data.format === 'json') {
    rows = data.rows
    header = rows.length ? Object.keys(rows[0]!) : []
  } else if (data.format === 'rows') {
    if (!data.rows.length) throw new Error('rows 형식은 첫 행에 헤더가 필요합니다.')
    header = data.rows[0]!.map(String)
    rows = tableToRows(data.rows[0]!, data.rows.slice(1))
  } else {
    if (!data.columns.length) throw new Error('columns 형식에 열이 없습니다.')
    const length = Math.max(...data.columns.map(column => column.length - 1))
    header = data.columns.map(column => String(column[0]))
    const body = Array.from({ length }, (_, row) => data.columns.map(column => column[row + 1] ?? null))
    rows = tableToRows(data.columns.map(column => column[0] ?? null), body)
  }
  const x = data.keys?.x ?? header[0]
  if (!x) throw new Error('분류(x) 키를 찾을 수 없습니다.')
  const valueKeys = data.keys?.value?.length ? data.keys.value : header.filter(key => key !== x && key !== data.keys?.size && key !== data.keys?.label)
  if (!valueKeys.length) throw new Error('값(value) 키가 없습니다. keys.value를 지정하세요.')
  for (const key of [x, ...valueKeys, ...(data.keys?.size ? [data.keys.size] : []), ...(data.keys?.label ? [data.keys.label] : [])]) {
    if (rows.length && !(key in rows[0]!)) throw new Error(`데이터에 '${key}' 키가 없습니다.`)
  }
  const sizeKey = data.keys?.size
  return {
    categories: rows.map(row => String(row[data.keys?.label ?? x] ?? '')),
    xValues: rows.map(row => toNumber(row[x])),
    series: valueKeys.map(key => ({
      key, name: names[key] ?? key,
      values: rows.map(row => toNumber(row[key])),
      ...(sizeKey ? { sizes: rows.map(row => toNumber(row[sizeKey])) } : {}),
    })),
  }
}

export function formatChartValue(value: unknown, format: NovaValueFormat = 'number', unit = ''): string {
  const number = typeof value === 'number' ? value : Number(value)
  if (value === null || value === undefined || value === '' || !Number.isFinite(number)) return '—'
  if (format === 'percent') return `${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(number)}%`
  const text = format === 'compact'
    ? new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 }).format(number)
    : new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format(number)
  return text + unit
}

/** 분류별 합계 대비 비율(%)로 바꾼다. 합이 0이면 0. */
export function toPercentStack(series: (number | null)[][]): number[][] {
  const length = Math.max(0, ...series.map(values => values.length))
  const totals = Array.from({ length }, (_, index) => series.reduce((sum, values) => sum + Math.max(0, values[index] ?? 0), 0))
  return series.map(values => values.map((value, index) => totals[index] ? Math.round((Math.max(0, value ?? 0) / totals[index]!) * 10000) / 100 : 0))
}

export const chartTypeLabels: Record<NovaBuiltinChartType, string> = {
  line: '라인', spline: '스플라인', step: '스텝', area: '영역', 'area-range': '범위 영역', 'stack-area': '누적 영역', 'stack-area-100': '누적 영역 100%',
  bar: '막대', 'bar-range': '범위 막대', 'stack-bar': '누적 막대', 'stack-bar-100': '누적 막대 100%', pie: '파이', donut: '도넛', gauge: '게이지', scatter: '산점도', bubble: '버블',
}

// ── 등록형 확장 ─────────────────────────────────────────────────────────────

export interface NovaChartBuildContext {
  /** 사용자가 넘긴 원본 설정(type은 등록한 이름) */
  config: NovaChartConfig
  theme: NovaChartTheme
  data: NormalizedChartData
  colors: string[]
  /** base 종류로 변환한 option. base가 없으면 제목·범례·툴팁·접근성만 있는 골격 */
  option: Option
  /** 축 형식·단위를 반영한 값 표기 */
  valueText: (value: unknown) => string
}

export interface NovaChartTypeDefinition {
  /** 화면·접근성 요약에 쓰는 이름 */
  label: string
  /** 먼저 이 내장 종류로 변환한 뒤 build에서 다듬는다 */
  base?: NovaBuiltinChartType
  /** 추가로 필요한 ECharts 모듈(echarts/charts·components). NovaChart가 렌더 전에 use()로 등록한다. */
  modules?: unknown[]
  /** 최종 option을 반환한다. context.option을 고쳐 반환해도 된다. */
  build: (context: NovaChartBuildContext) => Option
  /** 화면 읽기 요약. 없으면 base 기준 요약을 쓴다. */
  describe?: (config: NovaChartConfig, data: NormalizedChartData) => string
}

const chartRegistry = new Map<string, NovaChartTypeDefinition>()

/**
 * 차트 종류를 등록한다. 등록 해제 함수를 반환한다.
 * 내장 종류 이름은 쓸 수 없고, 같은 이름은 replace: true일 때만 덮어쓴다.
 */
export function registerChartType(type: string, definition: NovaChartTypeDefinition, options: { replace?: boolean } = {}): () => void {
  if (!/^[a-z][a-z0-9-]*$/.test(type)) throw new Error(`차트 종류 이름은 영문 소문자·숫자·하이픈만 쓸 수 있습니다: ${type}`)
  if (type in chartTypeInfo) throw new Error(`내장 차트 종류와 이름이 같습니다: ${type}`)
  if (chartRegistry.has(type) && !options.replace) throw new Error(`이미 등록된 차트 종류입니다: ${type}`)
  if (definition.base && !(definition.base in chartTypeInfo)) throw new Error(`base는 내장 차트 종류여야 합니다: ${definition.base}`)
  chartRegistry.set(type, definition)
  return () => { if (chartRegistry.get(type) === definition) chartRegistry.delete(type) }
}

export function getChartType(type: string): NovaChartTypeDefinition | undefined { return chartRegistry.get(type) }
export function listChartTypes(): string[] { return [...Object.keys(chartTypeInfo), ...chartRegistry.keys()] }
export function chartTypeLabel(type: NovaChartType): string { return chartTypeLabels[type as NovaBuiltinChartType] ?? chartRegistry.get(type)?.label ?? type }

function resolveType(type: NovaChartType): { info: ChartTypeInfo; kind: NovaBuiltinChartType | ''; definition?: NovaChartTypeDefinition } {
  const builtin = chartTypeInfo[type as NovaBuiltinChartType]
  if (builtin) return { info: builtin, kind: type as NovaBuiltinChartType }
  const definition = chartRegistry.get(type)
  if (!definition) throw new Error(`지원하지 않는 차트 종류입니다: ${type}`)
  return definition.base ? { info: chartTypeInfo[definition.base], kind: definition.base, definition } : { info: { family: 'custom' }, kind: '', definition }
}

// ── 기준선 · extend ─────────────────────────────────────────────────────────

const toneColors: Record<'dark' | 'light', Record<Exclude<NovaReferenceTone, 'neutral' | 'primary'>, string>> = {
  light: { success: '#0f7a52', warning: '#9a6700', danger: '#c62f2f' },
  dark: { success: '#3fc28f', warning: '#e3a72f', danger: '#ff7b7b' },
}
export function referenceToneColor(tone: NovaReferenceTone = 'neutral', theme: NovaChartTheme): string {
  if (tone === 'neutral') return theme.muted
  if (tone === 'primary') return theme.primary
  return toneColors[theme.mode][tone]
}

function referenceMarkLine(lines: NovaReferenceLine[] | undefined, theme: NovaChartTheme, rotated: boolean, valueText: (value: unknown) => string): Option | undefined {
  if (!lines?.length) return undefined
  return {
    symbol: 'none', animation: false,
    emphasis: { disabled: true },
    data: lines.map(line => {
      const onValue = (line.axis ?? 'value') === 'value'
      const key = onValue === rotated ? 'xAxis' : 'yAxis'
      const color = referenceToneColor(line.tone, theme)
      const text = `${line.label ? `${line.label} ` : ''}${onValue ? valueText(line.value) : String(line.value)}`
      return {
        [key]: line.value, name: line.label ?? '',
        lineStyle: { color, type: 'dashed', width: 1.5 },
        label: { show: true, color, fontFamily: theme.font, position: 'insideEndTop', formatter: text.replace(/[{}]/g, '') },
      }
    }),
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype

/** source를 target에 깊게 합친다. 객체끼리는 재귀로 합치고(사본), 배열·함수·값은 교체한다. */
export function mergeChartOption<T extends Record<string, any>>(target: T, source: Record<string, unknown>): T {
  for (const [key, value] of Object.entries(source)) {
    const current = (target as Record<string, unknown>)[key]
    ;(target as Record<string, unknown>)[key] = isPlainObject(value)
      ? mergeChartOption(isPlainObject(current) ? { ...current } : {}, value)
      : value
  }
  return target
}

function applyExtend(option: Option, extend: NovaChartExtend | undefined): Option {
  if (!extend) return option
  if (extend.option) mergeChartOption(option, extend.option)
  if (extend.series && Array.isArray(option.series)) {
    const visible = (option.series as Option[]).filter(series => !String(series.name ?? '').startsWith('__'))
    if (Array.isArray(extend.series)) extend.series.forEach((patch, index) => { if (visible[index]) mergeChartOption(visible[index]!, patch) })
    else for (const series of visible) mergeChartOption(series, extend.series)
  }
  return option
}

/** 화면 읽기 프로그램용 요약. 제목·종류·분류 범위·계열별 최솟값과 최댓값을 한국어 문장으로 만든다. */
export function describeChart(config: NovaChartConfig, data: NormalizedChartData = normalizeChartData(config.data, config.names)): string {
  const { info, definition } = resolveType(config.type)
  if (definition?.describe) return definition.describe(config, data)
  const unit = config.gauge?.unit ?? config.axis?.y?.unit ?? ''
  const head = `${config.title?.text ? `${config.title.text}. ` : ''}${chartTypeLabel(config.type)} 차트입니다.`
  if (info.family === 'custom') return head
  if (info.family === 'gauge') return `${head} ${data.categories[0] ?? ''} ${formatChartValue(data.series[0]?.values[0])}${unit}, 범위 ${formatChartValue(config.gauge?.min ?? 0)}~${formatChartValue(config.gauge?.max ?? 100)}${unit}.`
  if (info.family === 'pie') {
    const values = data.series[0]?.values ?? []
    const total = values.reduce<number>((sum, value) => sum + Math.max(0, value ?? 0), 0)
    return `${head} ${data.categories.map((name, index) => `${name} ${formatChartValue(values[index])}(${formatChartValue(total ? ((values[index] ?? 0) / total) * 100 : 0, 'percent')})`).join(', ')}.`
  }
  const span = data.categories.length ? ` 항목 ${data.categories.length}개(${data.categories[0]}~${data.categories.at(-1)}).` : ''
  if (info.range) {
    const [low, high] = data.series
    const lows = (low?.values ?? []).filter((value): value is number => value !== null)
    const highs = (high?.values ?? []).filter((value): value is number => value !== null)
    return `${head}${span} 하한 최소 ${formatChartValue(Math.min(...lows))}${unit}, 상한 최대 ${formatChartValue(Math.max(...highs))}${unit}.`
  }
  const series = data.series.map(item => {
    const numbers = item.values.filter((value): value is number => value !== null)
    return numbers.length ? `${item.name} 최소 ${formatChartValue(Math.min(...numbers))}${unit}, 최대 ${formatChartValue(Math.max(...numbers))}${unit}` : `${item.name} 값 없음`
  })
  return `${head}${span} ${series.join('; ')}.`
}

const lineTypes = ['solid', 'dashed', 'dotted', [8, 3, 2, 3]] as const
const symbols = ['circle', 'rect', 'triangle', 'diamond'] as const

/** Grid·UX와 같은 절제된 동작: 장식용 등장 효과 없이 공통 전환 시간만 쓴다. */
function animationOption(enabled: boolean, motion: number): Option {
  if (!enabled || motion <= 0) return { animation: false }
  return { animation: true, animationDuration: motion, animationDurationUpdate: motion, animationEasing: 'cubicOut', animationEasingUpdate: 'cubicOut' }
}

function paletteFor(config: NovaChartConfig, theme: NovaChartTheme) {
  const palette = chartPalettes[config.palette ?? 'default']
  return palette[theme.mode]
}

/**
 * NOVA 설정을 ECharts 6 option으로 변환하는 순수 함수. 같은 입력이면 항상 같은 출력이다.
 * 순서: 내장(또는 등록 종류의 base) 변환 → 등록 종류의 build → extend 덮어쓰기.
 */
export function toEChartsOption(config: NovaChartConfig, theme: NovaChartTheme): Option {
  const { info, kind, definition } = resolveType(config.type)
  const data = normalizeChartData(config.data, config.names)
  const colors = paletteFor(config, theme)
  const format = info.percent ? 'percent' : config.axis?.y?.format ?? 'number'
  const unit = info.percent ? '' : config.axis?.y?.unit ?? ''
  const valueText = (value: unknown) => formatChartValue(value, format, unit)
  let option = builtinOption(config, theme, info, kind, data, colors, valueText)
  if (definition) option = definition.build({ config, theme, data, colors, option, valueText })
  return applyExtend(option, config.extend)
}

function builtinOption(config: NovaChartConfig, theme: NovaChartTheme, info: ChartTypeInfo, kind: NovaBuiltinChartType | '', data: NormalizedChartData, colors: string[], valueText: (value: unknown) => string): Option {
  const pattern = !!config.a11y?.pattern
  const titleShown = config.title?.show !== false && !!config.title?.text
  const seriesCount = info.family === 'pie' ? data.categories.length : info.range ? 1 : data.series.length
  const legendShown = info.family !== 'gauge' && (config.legend?.show ?? seriesCount > 1)
  const legendBottom = config.legend?.position === 'bottom'
  const tooltipShown = config.tooltip?.show !== false

  const option: Option = {
    color: colors,
    backgroundColor: 'transparent',
    textStyle: { fontFamily: theme.font, color: theme.text },
    ...animationOption(config.animation !== false, theme.motion),
    aria: {
      enabled: true,
      label: { description: config.a11y?.description ?? describeChart(config, data) },
      decal: { show: pattern },
    },
    title: {
      show: titleShown, text: config.title?.text ?? '', subtext: config.title?.subtext ?? '',
      left: 'center', top: 4,
      textStyle: { color: theme.text, fontSize: 16, fontWeight: 600, fontFamily: theme.font },
      subtextStyle: { color: theme.muted, fontSize: 12, fontFamily: theme.font },
    },
    legend: {
      show: legendShown, type: 'scroll', icon: 'roundRect', itemWidth: 12, itemHeight: 12,
      ...(legendBottom ? { bottom: config.range?.show ? 44 : 4 } : { top: titleShown ? (config.title?.subtext ? 54 : 34) : 4 }),
      textStyle: { color: theme.text, fontFamily: theme.font },
      pageTextStyle: { color: theme.muted }, pageIconColor: theme.primary, pageIconInactiveColor: theme.border,
    },
    tooltip: {
      show: tooltipShown, confine: true, appendTo: 'body',
      backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, padding: [8, 12],
      textStyle: { color: theme.text, fontFamily: theme.font, fontSize: 13 },
      extraCssText: 'box-shadow:0 6px 24px rgba(0,0,0,.18);border-radius:6px;',
    },
  }

  if (info.family === 'custom') return option
  if (info.family === 'pie') return pieOption(option, config, theme, data, colors, valueText, kind === 'donut')
  if (info.family === 'gauge') return gaugeOption(option, config, theme, data, colors)

  const rotated = !!config.axis?.rotated && info.family === 'cartesian'
  const top = (titleShown ? (config.title?.subtext ? 58 : 38) : 12) + (legendShown && !legendBottom ? 30 : 0)
  const bottom = (config.range?.show ? 52 : 12) + (legendShown && legendBottom ? 30 : 0)
  option.grid = { left: 16, right: rotated && config.range?.show ? 56 : 24, top, bottom, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' }

  const axisLine = { show: config.axis?.line !== false, lineStyle: { color: theme.border } }
  const axisTick = { show: config.axis?.tick !== false, alignWithLabel: true, lineStyle: { color: theme.border } }
  const splitLine = (show: boolean) => ({ show, lineStyle: { color: theme.border, opacity: 0.7 } })
  const axisLabel = { color: theme.muted, fontFamily: theme.font, hideOverlap: true }
  const gridShown = config.grid?.show !== false
  const isBar = kind.includes('bar')

  const valueAxis: Option = {
    type: 'value', name: config.axis?.y?.name, nameTextStyle: { color: theme.muted },
    min: info.percent ? 0 : config.axis?.y?.min, max: info.percent ? 100 : config.axis?.y?.max,
    axisLine, axisTick: { ...axisTick, alignWithLabel: false },
    axisLabel: { ...axisLabel, formatter: (value: number) => valueText(value) },
    splitLine: splitLine(gridShown),
  }
  const categoryAxis: Option = info.family === 'xy'
    ? { type: 'value', name: config.axis?.x?.name, nameTextStyle: { color: theme.muted }, scale: true, axisLine, axisTick, axisLabel, splitLine: splitLine(gridShown) }
    : {
        type: 'category', name: config.axis?.x?.name, nameTextStyle: { color: theme.muted }, data: data.categories,
        boundaryGap: isBar, axisLine, axisTick, axisLabel, splitLine: splitLine(gridShown && !isBar),
      }
  if (info.family === 'xy') valueAxis.scale = true
  option.xAxis = rotated ? valueAxis : categoryAxis
  option.yAxis = rotated ? { ...categoryAxis, inverse: true } : valueAxis

  option.tooltip.trigger = info.family === 'xy' ? 'item' : 'axis'
  option.tooltip.axisPointer = config.tooltip?.crosshair
    ? { type: 'cross', crossStyle: { color: theme.muted }, label: { backgroundColor: theme.primary, color: theme.background } }
    : { type: isBar ? 'shadow' : 'line', lineStyle: { color: theme.muted }, shadowStyle: { color: theme.border, opacity: 0.35 } }
  option.tooltip.valueFormatter = (value: unknown) => valueText(value)

  if (config.range?.show && info.family !== 'xy') {
    const axisIndex = rotated ? { yAxisIndex: 0 } : { xAxisIndex: 0 }
    option.dataZoom = [
      {
        type: 'slider', ...axisIndex, start: config.range.start ?? 0, end: config.range.end ?? 100,
        ...(rotated ? { right: 8, width: 24, orient: 'vertical' } : { bottom: 8, height: 28 }),
        borderColor: theme.border, backgroundColor: 'transparent', fillerColor: hexAlpha(theme.primary, 0.16),
        dataBackground: { lineStyle: { color: theme.muted }, areaStyle: { color: theme.border } },
        selectedDataBackground: { lineStyle: { color: theme.primary }, areaStyle: { color: hexAlpha(theme.primary, 0.3) } },
        handleStyle: { color: theme.surface, borderColor: theme.primary }, moveHandleStyle: { color: theme.primary },
        textStyle: { color: theme.muted, fontFamily: theme.font }, brushSelect: false,
      },
      { type: 'inside', ...axisIndex, zoomOnMouseWheel: 'ctrl', moveOnMouseWheel: false, moveOnMouseMove: true },
    ]
  }

  const wide = !!config.mark?.wide
  const emphasisMark = !!config.mark?.emphasis
  const labelShown = !!config.label?.show
  const label = (position: string) => ({ show: labelShown, position, color: theme.text, fontFamily: theme.font, formatter: (params: { value: unknown }) => valueText(Array.isArray(params.value) ? params.value[rotated ? 0 : 1] : params.value) })

  if (info.family === 'xy') {
    const bubble = kind === 'bubble'
    const allSizes = data.series.flatMap(series => series.sizes ?? []).filter((value): value is number => value !== null)
    const maxSize = Math.max(1, ...allSizes)
    option.series = data.series.map((series, index) => ({
      type: 'scatter', name: series.name,
      data: series.values.map((value, row) => [data.xValues?.[row] ?? null, value, series.sizes?.[row] ?? null, data.categories[row]]),
      symbol: pattern ? symbols[index % symbols.length] : 'circle',
      symbolSize: bubble
        ? (value: (number | null)[]) => 10 + Math.sqrt(Math.max(0, value[2] ?? 0) / maxSize) * (wide ? 54 : 40)
        : wide ? 16 : 11,
      itemStyle: { opacity: bubble ? 0.78 : 0.9, borderColor: theme.background, borderWidth: 2, ...(emphasisMark ? { borderType: 'dashed', borderColor: theme.text } : {}) },
      emphasis: { focus: 'series', scale: 1.2 },
      label: { show: labelShown, position: 'top', color: theme.text, formatter: (params: { value: unknown[] }) => String(params.value[3] ?? '') },
    }))
    option.tooltip.formatter = (params: { seriesName: string; value: (number | null)[]; marker: string }) => {
      const [x, y, size, name] = params.value
      return `${params.marker}<b>${escapeHtml(String(name ?? ''))}</b> · ${escapeHtml(params.seriesName)}<br>${escapeHtml(config.axis?.x?.name ?? 'x')}: ${formatChartValue(x)}<br>${escapeHtml(config.axis?.y?.name ?? 'y')}: ${valueText(y)}${bubble ? `<br>${escapeHtml(config.names?.[config.data.keys?.size ?? ''] ?? '크기')}: ${formatChartValue(size)}` : ''}`
    }
    return withReferenceLines(option, config, theme, false, valueText)
  }

  if (info.range) {
    const [low, high] = data.series
    if (!low || !high) throw new Error('범위형 차트는 keys.value에 [하한, 상한] 2개 키가 필요합니다.')
    const name = config.names?.[`${low.key}~${high.key}`] ?? `${low.name} ~ ${high.name}`
    const diff = low.values.map((value, index) => value === null || high.values[index] === null ? null : high.values[index]! - value)
    const color = colors[0]!
    option.legend.data = [name]
    option.tooltip.formatter = (params: { dataIndex: number; axisValueLabel: string }[]) => {
      const index = params[0]?.dataIndex ?? 0
      return `<b>${escapeHtml(params[0]?.axisValueLabel ?? '')}</b><br>${escapeHtml(name)}: ${valueText(low.values[index])} ~ ${valueText(high.values[index])}`
    }
    if (kind === 'bar-range') {
      option.series = [
        { type: 'bar', name: '__base', stack: 'range', data: low.values, itemStyle: { color: 'transparent' }, emphasis: { disabled: true }, tooltip: { show: false }, barMaxWidth: wide ? 44 : 26 },
        { type: 'bar', name, stack: 'range', data: diff, barMaxWidth: wide ? 44 : 26, itemStyle: { color, borderRadius: emphasisMark ? 12 : 4 }, label: { ...label(rotated ? 'right' : 'top'), formatter: (params: { dataIndex: number }) => `${valueText(low.values[params.dataIndex])}~${valueText(high.values[params.dataIndex])}` } },
      ]
    } else {
      const common = { type: 'line', smooth: emphasisMark, symbol: 'none', emphasis: { disabled: true } }
      option.series = [
        { ...common, name: '__base', stack: 'range', data: low.values, lineStyle: { color, width: 2 }, tooltip: { show: false } },
        { ...common, name, stack: 'range', data: diff, lineStyle: { width: 0 }, areaStyle: { color, opacity: 0.22 }, itemStyle: { color } },
        { ...common, name: '__high', data: high.values, lineStyle: { color, width: 2 }, tooltip: { show: false } },
      ]
    }
    return withReferenceLines(option, config, theme, rotated, valueText)
  }

  const values = info.percent ? toPercentStack(data.series.map(series => series.values)) : data.series.map(series => series.values)
  const last = data.series.length - 1
  option.series = data.series.map((series, index) => {
    const base: Option = { name: series.name, data: values[index], emphasis: { focus: 'series' } }
    if (isBar) {
      const radius = emphasisMark ? 12 : 4
      const top = !info.stacked || index === last
      return {
        ...base, type: 'bar', stack: info.stacked ? 'total' : undefined,
        barMaxWidth: (info.stacked ? 44 : 28) * (wide ? 1.6 : 1), barGap: '15%',
        itemStyle: {
          borderRadius: top ? (rotated ? [0, radius, radius, 0] : [radius, radius, 0, 0]) : 0,
          ...(info.stacked ? { borderColor: theme.background, borderWidth: 1 } : {}),
        },
        label: label(info.stacked ? 'inside' : rotated ? 'right' : 'top'),
      }
    }
    const area = kind.includes('area')
    return {
      ...base, type: 'line', stack: info.stacked ? 'total' : undefined,
      smooth: kind === 'spline', step: kind === 'step' ? 'middle' : undefined,
      symbol: pattern ? symbols[index % symbols.length] : 'circle',
      symbolSize: wide ? 12 : emphasisMark ? 11 : 8, showSymbol: data.categories.length <= 40,
      lineStyle: { width: 2, type: pattern ? lineTypes[index % lineTypes.length] : 'solid' },
      itemStyle: emphasisMark
        ? { borderColor: theme.text, borderWidth: 2, borderType: 'dashed' }
        : { borderColor: theme.background, borderWidth: 2 },
      areaStyle: area ? { opacity: info.stacked ? 0.55 : 0.18 } : undefined,
      label: label(rotated ? 'right' : 'top'),
      connectNulls: false,
    }
  })
  if (info.stacked && !info.percent) {
    option.tooltip.formatter = (params: { axisValueLabel: string; marker: string; seriesName: string; value: number | null }[]) => {
      const total = params.reduce((sum, item) => sum + (typeof item.value === 'number' ? item.value : 0), 0)
      return `<b>${escapeHtml(params[0]?.axisValueLabel ?? '')}</b>`
        + params.map(item => `<br>${item.marker}${escapeHtml(item.seriesName)}: ${valueText(item.value)}`).join('')
        + `<br><b>합계 ${valueText(total)}</b>`
    }
  }
  return withReferenceLines(option, config, theme, rotated, valueText)
}

/** 기준선을 첫 번째 보이는 계열에 붙인다. */
function withReferenceLines(option: Option, config: NovaChartConfig, theme: NovaChartTheme, rotated: boolean, valueText: (value: unknown) => string): Option {
  const markLine = referenceMarkLine(config.referenceLines, theme, rotated, valueText)
  const target = (option.series as Option[] | undefined)?.find(series => !String(series.name ?? '').startsWith('__'))
  if (markLine && target) target.markLine = markLine
  return option
}

function pieOption(option: Option, config: NovaChartConfig, theme: NovaChartTheme, data: NormalizedChartData, colors: string[], valueText: (value: unknown) => string, donut: boolean): Option {
  const series = data.series[0]
  if (!series) throw new Error('원형 차트에는 값 계열이 1개 필요합니다.')
  const inner = donut ? config.pie?.innerRadius ?? 52 : 0
  const items = data.categories.map((name, index) => ({ name, value: series.values[index] ?? 0 }))
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const innerLabel = !!config.pie?.innerLabel
  const outerLabel = config.pie?.outerLabel ?? false
  const legendShown = option.legend.show
  option.legend = { ...option.legend, orient: 'horizontal' }
  option.tooltip.trigger = 'item'
  option.tooltip.formatter = (params: { marker: string; name: string; value: number; percent: number }) =>
    `${params.marker}<b>${escapeHtml(params.name)}</b><br>${valueText(params.value)} · ${formatChartValue(params.percent, 'percent')}`
  const titleShown = option.title.show
  const centerY = `${54 + (titleShown ? 3 : 0) + (legendShown && config.legend?.position !== 'bottom' ? 3 : 0) - (legendShown && config.legend?.position === 'bottom' ? 4 : 0)}%`
  option.series = [{
    type: 'pie', name: series.name, data: items,
    radius: [`${inner}%`, outerLabel ? '62%' : '72%'], center: ['50%', centerY],
    padAngle: config.pie?.gap === false ? 0 : 1.5,
    itemStyle: { borderRadius: config.pie?.cornerRadius ?? 0, borderColor: theme.background, borderWidth: config.pie?.gap === false ? 0 : 2 },
    label: innerLabel || outerLabel
      ? {
          show: true, position: outerLabel ? 'outside' : 'inside', color: outerLabel ? theme.text : '#ffffff', fontFamily: theme.font,
          formatter: outerLabel ? (innerLabel ? '{b}\n{d}%' : '{b}') : '{d}%',
          textBorderColor: outerLabel ? 'transparent' : 'rgba(0,0,0,.35)', textBorderWidth: outerLabel ? 0 : 2,
        }
      : { show: false },
    labelLine: { show: outerLabel, lineStyle: { color: theme.border } },
    emphasis: { scale: true, scaleSize: 6 },
  }]
  if (donut) {
    option.graphic = [{
      type: 'text', left: 'center', top: centerY, silent: true,
      style: {
        text: config.pie?.centerText ?? `합계\n${valueText(total)}`, fill: theme.text, font: `600 18px ${theme.font}`,
        align: 'center', verticalAlign: 'middle', lineHeight: 24,
      },
    }]
  }
  option.color = colors
  return option
}

function gaugeOption(option: Option, config: NovaChartConfig, theme: NovaChartTheme, data: NormalizedChartData, colors: string[]): Option {
  const value = data.series[0]?.values[0]
  if (value === null || value === undefined) throw new Error('게이지에는 숫자 값 1개가 필요합니다.')
  const min = config.gauge?.min ?? 0
  const max = config.gauge?.max ?? 100
  const unit = config.gauge?.unit ?? ''
  option.legend.show = false
  option.tooltip.trigger = 'item'
  option.tooltip.formatter = (params: { name: string; value: number }) => `<b>${escapeHtml(params.name)}</b><br>${formatChartValue(params.value)}${escapeHtml(unit)}`
  option.series = [{
    type: 'gauge', name: data.series[0]!.name, min, max, startAngle: 210, endAngle: -30,
    center: ['50%', option.title.show ? '60%' : '56%'], radius: '86%',
    progress: { show: true, width: 16, roundCap: true, itemStyle: { color: colors[0] } },
    axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, theme.border]] } },
    pointer: { show: !!config.mark?.emphasis, length: '58%', width: 5, itemStyle: { color: theme.text } },
    anchor: { show: !!config.mark?.emphasis, size: 12, itemStyle: { color: theme.text } },
    axisTick: { show: config.axis?.tick !== false, distance: -22, length: 5, lineStyle: { color: theme.muted } },
    splitLine: { show: config.axis?.tick !== false, distance: -24, length: 10, lineStyle: { color: theme.muted, width: 1.5 } },
    splitNumber: 4,
    axisLabel: { show: config.gauge?.label !== false, distance: 36, color: theme.muted, fontFamily: theme.font, formatter: (number: number) => formatChartValue(number) },
    title: { show: true, offsetCenter: [0, '34%'], color: theme.muted, fontFamily: theme.font, fontSize: 13 },
    detail: { valueAnimation: true, offsetCenter: [0, '4%'], color: theme.text, fontFamily: theme.font, fontSize: 30, fontWeight: 600, formatter: (number: number) => `${formatChartValue(number)}${unit}` },
    data: [{ value, name: data.categories[0] ?? data.series[0]!.name }],
  }]
  return option
}

function hexAlpha(color: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim())
  if (!match) return color
  const int = Number.parseInt(match[1]!, 16)
  return `rgba(${(int >> 16) & 255},${(int >> 8) & 255},${int & 255},${alpha})`
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

/** 데모 코드 탭용 직렬화. 함수는 지워지지 않고 표식으로 남긴다. */
export function serializeOption(option: unknown): string {
  return JSON.stringify(option, (_key, value) => typeof value === 'function' ? '[함수]' : value, 2)
}

// ── 내장 확장: NOVA 차별화 T16 트레이딩 라인(ADR-006) ─────────────────────────
// Stock SkEquityChart의 동작(범위 확대·원금 기준선·그라디언트 영역·손익 툴팁)을 등록형 확장으로 제공한다.

registerChartType('equity', {
  label: '트레이딩 라인',
  base: 'area',
  describe(config, data) {
    const values = data.series[0]?.values.filter((value): value is number => value !== null) ?? []
    const baseline = Number(config.referenceLines?.[0]?.value ?? values[0] ?? 0)
    const last = values.at(-1) ?? 0
    const unit = config.axis?.y?.unit ?? ''
    const rate = baseline ? ((last - baseline) / baseline) * 100 : 0
    return `${config.title?.text ? `${config.title.text}. ` : ''}트레이딩 라인 차트입니다. 기준 ${formatChartValue(baseline)}${unit}, 마지막 ${formatChartValue(last)}${unit}, 손익률 ${rate >= 0 ? '+' : ''}${formatChartValue(rate, 'percent')}.`
  },
  build({ option, config, theme, data, colors, valueText }) {
    const target = (option.series as Option[]).find(series => !String(series.name ?? '').startsWith('__'))
    const values = data.series[0]?.values ?? []
    const baseline = Number(config.referenceLines?.[0]?.value ?? values.find(value => value !== null) ?? 0)
    const color = colors[0]!
    if (target) {
      target.smooth = true
      target.showSymbol = false
      target.lineStyle = { ...target.lineStyle, width: 2, color }
      target.areaStyle = { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: hexAlpha(color, 0.32) }, { offset: 1, color: hexAlpha(color, 0) }] } }
    }
    const valueAxis = config.axis?.rotated ? option.xAxis : option.yAxis
    if (valueAxis && config.axis?.y?.min === undefined) valueAxis.scale = true
    const up = referenceToneColor('success', theme), down = referenceToneColor('danger', theme)
    option.tooltip.formatter = (params: { axisValueLabel: string; marker: string; seriesName: string; value: number | null }[]) => {
      const point = params.find(item => !item.seriesName.startsWith('__')) ?? params[0]
      if (!point) return ''
      const value = Number(point.value)
      const diff = value - baseline
      const rate = baseline ? (diff / baseline) * 100 : 0
      const gain = diff >= 0
      return `<b>${escapeHtml(point.axisValueLabel)}</b><br>${point.marker}${escapeHtml(point.seriesName)}: ${valueText(value)}`
        + `<br><span style="color:${gain ? up : down}">${gain ? '▲ 이익 +' : '▼ 손실 -'}${valueText(Math.abs(diff))} (${gain ? '+' : '-'}${formatChartValue(Math.abs(rate), 'percent')})</span>`
    }
    return option
  },
})

// ── 내장 확장: 상태 도넛(PROVE DonutChart 완료·진행·실패) ─────────────────────
// 상태 색은 분류 이름에 고정한다(순서·팔레트와 무관). 노랑은 밝은 배경 대비가 낮아 이름·비율 라벨을 항상 붙인다.
// 검증(dataviz validate_palette): CVD 최소 ΔE 8.9, 일반 시야 26.4 통과. 노랑 명도·밝은 배경 대비는 라벨로 보완.

export const statusColors: Record<NovaStatus, string> = { good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d' }
export const statusLabels: Record<NovaStatus, string> = { good: '정상', warning: '주의', critical: '위험' }

registerChartType('status-donut', {
  label: '상태 도넛',
  base: 'donut',
  build({ option, config, theme, data }) {
    const map = config.status ?? {}
    const missing = data.categories.filter(name => !map[name])
    if (missing.length) throw new Error(`상태 도넛은 모든 분류의 상태(good·warning·critical)를 status에 지정해야 합니다: ${missing.join(', ')}`)
    const series = option.series[0]
    series.data = series.data.map((item: { name: string; value: number }) => ({ ...item, itemStyle: { color: statusColors[map[item.name]!] } }))
    series.radius = [series.radius[0], '62%']
    series.label = { show: true, position: 'outside', color: theme.text, fontFamily: theme.font, formatter: (params: { name: string; percent: number }) => `${params.name} · ${statusLabels[map[params.name]!]} ${formatChartValue(params.percent, 'percent')}` }
    series.labelLine = { show: true, lineStyle: { color: theme.border } }
    option.color = data.categories.map(name => statusColors[map[name]!])
    return option
  },
})
