import { describe, it, expect } from 'vitest'
import { normalizeChartData, toEChartsOption, toPercentStack, formatChartValue, chartPalettes, serializeOption, registerChartType, getChartType, listChartTypes, describeChart, mergeChartOption, statusColors } from '../packages/chart/shared/core'
import { applyChartToggles, chartPresets, chartToggles } from '../packages/chart/shared/presets'
import { chartDemoConfigs } from '../apps/portal/app/data/chart-demo'
import type { NovaChartConfig, NovaChartTheme } from '../packages/chart/shared/types'

const dark: NovaChartTheme = { mode: 'dark', text: '#eeedf0', muted: '#aaa7b2', border: '#36353d', surface: '#1d1d22', background: '#151518', primary: '#b7a2eb', font: 'sans-serif', motion: 200 }
const light: NovaChartTheme = { ...dark, mode: 'light', text: '#27252e', background: '#f8f8fa' }
const rows = [{ m: '1월', a: 10, b: '20' }, { m: '2월', a: '1,200', b: 'x' }]

describe('Chart data formats', () => {
  it('normalizes json, rows and columns to the same series', () => {
    const json = normalizeChartData({ format: 'json', rows, keys: { x: 'm', value: ['a', 'b'] } }, { a: 'A' })
    const table = normalizeChartData({ format: 'rows', rows: [['m', 'a', 'b'], ['1월', 10, '20'], ['2월', '1,200', 'x']] }, { a: 'A' })
    const columns = normalizeChartData({ format: 'columns', columns: [['m', '1월', '2월'], ['a', 10, '1,200'], ['b', '20', 'x']] }, { a: 'A' })
    expect(json.categories).toEqual(['1월', '2월'])
    expect(json.series).toEqual([{ key: 'a', name: 'A', values: [10, 1200] }, { key: 'b', name: 'b', values: [20, null] }])
    expect(table).toEqual(json)
    expect(columns).toEqual(json)
  })
  it('rejects missing keys, duplicate headers and empty inputs with a readable message', () => {
    expect(() => normalizeChartData({ format: 'json', rows, keys: { x: 'm', value: ['none'] } })).toThrow("'none'")
    expect(() => normalizeChartData({ format: 'rows', rows: [['m', 'a', 'a'], ['1월', 1, 2]] })).toThrow('중복')
    expect(() => normalizeChartData({ format: 'columns', columns: [] })).toThrow('열이 없습니다')
  })
})

describe('Chart option conversion', () => {
  it('is deterministic and follows the theme palette in fixed order', () => {
    const config = chartDemoConfigs.spline
    expect(serializeOption(toEChartsOption(config, dark))).toBe(serializeOption(toEChartsOption(config, dark)))
    expect(toEChartsOption(config, dark).color).toEqual(chartPalettes.default.dark)
    expect(toEChartsOption(config, light).color).toEqual(chartPalettes.default.light)
    expect(toEChartsOption({ ...config, palette: 'nova' }, light).color[0]).toBe('#6250d6')
  })
  it('normalizes 100% stacks per category and fixes the value axis to 0~100', () => {
    expect(toPercentStack([[1, 3], [3, null]])).toEqual([[25, 100], [75, 0]])
    const option = toEChartsOption(chartDemoConfigs['stack-bar-100'], dark)
    const sums = option.series[0].data.map((_: number, index: number) => option.series.reduce((sum: number, series: { data: number[] }) => sum + series.data[index]!, 0))
    for (const sum of sums) expect(sum).toBeCloseTo(100, 1)
    expect(option.yAxis.max).toBe(100)
  })
  it('swaps axes when rotated and moves the range selector to the vertical axis', () => {
    const option = toEChartsOption(applyChartToggles(chartDemoConfigs.line, { rotate: true, range: true }), dark)
    expect(option.xAxis.type).toBe('value')
    expect(option.yAxis.type).toBe('category')
    expect(option.dataZoom[0].yAxisIndex).toBe(0)
  })
  it('builds range charts as an invisible base plus a visible band', () => {
    const option = toEChartsOption(chartDemoConfigs['bar-range'], dark)
    expect(option.series).toHaveLength(2)
    expect(option.series[0].itemStyle.color).toBe('transparent')
    expect(option.series[1].data[2]).toBe(5)
    expect(option.legend.data).toEqual(['소요일'])
  })
  it('enables decal patterns and distinct line dashes for the accessibility toggle', () => {
    const option = toEChartsOption(applyChartToggles(chartDemoConfigs.spline, { a11y: true }), dark)
    expect(option.aria.enabled).toBe(true)
    expect(option.aria.decal.show).toBe(true)
    expect(option.series.map((series: { lineStyle: { type: unknown } }) => series.lineStyle.type)).toEqual(['solid', 'dashed', 'dotted'])
  })
  it('renders every demo preset in both themes without throwing', () => {
    for (const preset of chartPresets) {
      const config = applyChartToggles(chartDemoConfigs[preset.type], preset.toggles)
      for (const theme of [dark, light]) expect(toEChartsOption(config, theme).series.length).toBeGreaterThan(0)
      for (const id of Object.keys(preset.toggles)) expect(chartToggles[id as keyof typeof chartToggles]).toBeDefined()
      for (const palette of preset.palettes) expect(chartPalettes[palette].maxSeries).toBeGreaterThanOrEqual(preset.type === 'pie' || preset.type === 'donut' ? 5 : 1)
    }
  })
  it('reports invalid gauge and range data instead of drawing a wrong chart', () => {
    const gauge: NovaChartConfig = { type: 'gauge', data: { format: 'json', rows: [{ n: '값', v: 'x' }], keys: { x: 'n', value: ['v'] } } }
    expect(() => toEChartsOption(gauge, dark)).toThrow('숫자 값')
    const range: NovaChartConfig = { type: 'area-range', data: { format: 'json', rows: [{ n: 'a', v: 1 }], keys: { x: 'n', value: ['v'] } } }
    expect(() => toEChartsOption(range, dark)).toThrow('2개 키')
  })
})

describe('Chart motion', () => {
  it('follows the shared NOVA motion duration and has no decorative entrance presets', () => {
    const option = toEChartsOption(chartDemoConfigs.line, dark)
    expect(option.animationDuration).toBe(200)
    expect(option.animationDurationUpdate).toBe(200)
    expect(option.animationDelay).toBeUndefined()
    expect(toEChartsOption({ ...chartDemoConfigs.line, animation: false }, dark).animation).toBe(false)
    expect(toEChartsOption(chartDemoConfigs.line, { ...dark, motion: 0 }).animation).toBe(false)
  })
})

describe('Chart toggles and formatting', () => {
  it('applies toggles to a copy and is idempotent', () => {
    const base = chartDemoConfigs.line
    const once = applyChartToggles(base, { grid: false, title: false, labels: true })
    expect(applyChartToggles(once, { grid: false, title: false, labels: true })).toEqual(once)
    expect(base.grid).toBeUndefined()
    const option = toEChartsOption(once, dark)
    expect(option.yAxis.splitLine.show).toBe(false)
    expect(option.title.show).toBe(false)
    expect(option.series[0].label.show).toBe(true)
  })
  it('formats values for Korean readers and marks missing values', () => {
    expect(formatChartValue(1234.5, 'number', '만')).toBe('1,234.5만')
    expect(formatChartValue(12.345, 'percent')).toBe('12.3%')
    expect(formatChartValue(null)).toBe('—')
  })
  it('keeps function values visible in serialized code', () => {
    expect(serializeOption({ a: () => 1 })).toContain('[함수]')
  })
})

describe('Chart screen reader summary', () => {
  it('describes title, type, span and per-series range in Korean', async () => {
    const { describeChart } = await import('../packages/chart/shared/core')
    expect(describeChart(chartDemoConfigs.bar)).toBe('부서별 요청 처리. 막대 차트입니다. 항목 6개(개발팀~영업팀). 접수 최소 58, 최대 148; 완료 최소 51, 최대 131.')
    expect(describeChart(chartDemoConfigs.gauge)).toContain('가용률 99.62%, 범위 98~100%')
    expect(toEChartsOption(chartDemoConfigs.pie, dark).aria.label.description).toContain('설정 변경 18(36%)')
  })
})

describe('Chart registry', () => {
  const config: NovaChartConfig = { type: 'test-radar', data: { format: 'json', rows, keys: { x: 'm', value: ['a'] } }, title: { text: '등록 테스트' } }
  it('builds a registered type from the shared skeleton and lists it', () => {
    const modules = [{ install() {} }]
    const off = registerChartType('test-radar', { label: '테스트 레이더', modules, build: ({ option, data }) => ({ ...option, series: [{ type: 'radar', data: data.series[0]!.values }] }) })
    try {
      const option = toEChartsOption(config, dark)
      expect(option.series).toEqual([{ type: 'radar', data: [10, 1200] }])
      expect(option.title.text).toBe('등록 테스트')
      expect(option.aria.label.description).toContain('테스트 레이더 차트입니다')
      expect(option.xAxis).toBeUndefined()
      expect(getChartType('test-radar')?.modules).toBe(modules)
      expect(listChartTypes()).toContain('test-radar')
    } finally { off() }
    expect(() => toEChartsOption(config, dark)).toThrow('지원하지 않는 차트 종류')
  })
  it('starts from a builtin base conversion when base is set', () => {
    const off = registerChartType('test-thin-bar', { label: '가는 막대', base: 'bar', build: ({ option }) => { option.series[0].barMaxWidth = 6; return option } })
    try {
      const option = toEChartsOption({ ...config, type: 'test-thin-bar' }, light)
      expect(option.series[0].type).toBe('bar')
      expect(option.series[0].barMaxWidth).toBe(6)
      expect(option.xAxis.type).toBe('category')
    } finally { off() }
  })
  it('rejects builtin names, duplicates, bad names and non-builtin bases', () => {
    const build = ({ option }: { option: Record<string, unknown> }) => option
    expect(() => registerChartType('line', { label: 'x', build })).toThrow('내장')
    expect(() => registerChartType('Bad Name', { label: 'x', build })).toThrow('영문 소문자')
    expect(() => registerChartType('test-base', { label: 'x', base: 'equity' as never, build })).toThrow('base')
    expect(() => registerChartType('equity', { label: 'x', build })).toThrow('이미 등록')
  })
})

describe('Chart reference lines and extend', () => {
  it('adds dashed reference lines on the value axis, and swaps the axis when rotated', () => {
    const base = applyChartToggles(chartDemoConfigs.line!, { reference: true })
    const line = toEChartsOption(base, light).series[0].markLine
    expect(line.data[0]).toMatchObject({ yAxis: 260, name: '월 목표', lineStyle: { type: 'dashed', color: '#9a6700' } })
    expect(line.data[0].label.formatter).toBe('월 목표 260만')
    const rotated = toEChartsOption({ ...base, axis: { ...base.axis, rotated: true } }, dark).series[0].markLine
    expect(rotated.data[0].xAxis).toBe(260)
    const category = toEChartsOption({ ...base, referenceLines: [{ value: '6월', axis: 'category', label: '개편' }] }, dark).series[0].markLine
    expect(category.data[0]).toMatchObject({ xAxis: '6월', label: { formatter: '개편 6월' } })
  })
  it('skips hidden helper series, ignores pie/gauge and can be switched off by the toggle', () => {
    const range = toEChartsOption({ ...chartDemoConfigs['bar-range']!, referenceLines: [{ value: 5, label: 'SLA' }] }, dark)
    expect(range.series[0].markLine).toBeUndefined()
    expect(range.series[1].markLine.data[0].xAxis).toBe(5) // 범위 막대 데모는 가로형이라 값 축이 x
    const pie = toEChartsOption({ ...chartDemoConfigs.donut!, referenceLines: [{ value: 5 }] }, dark)
    expect(pie.series[0].markLine).toBeUndefined()
    expect(toEChartsOption(applyChartToggles(chartDemoConfigs.line!, { reference: false }), dark).series[0].markLine).toBeUndefined()
  })
  it('deep-merges extend.option and applies extend.series to visible series only', () => {
    const formatter = () => 'custom'
    const option = toEChartsOption({
      ...chartDemoConfigs['bar-range']!,
      extend: { option: { tooltip: { formatter, borderWidth: 3 }, grid: { left: 40 } }, series: { label: { show: true, color: '#ff0000' } } },
    }, dark)
    expect(option.tooltip.formatter).toBe(formatter)
    expect(option.tooltip.borderWidth).toBe(3)
    expect(option.tooltip.backgroundColor).toBe(dark.surface)
    expect(option.grid.left).toBe(40)
    expect(option.grid.top).toBeGreaterThan(0)
    expect(option.series[0].label).toBeUndefined()
    expect(option.series[1].label).toMatchObject({ show: true, color: '#ff0000' })
    const indexed = toEChartsOption({ ...chartDemoConfigs.spline!, extend: { series: [{ smooth: false }, {}, { lineStyle: { width: 5 } }] } }, dark)
    expect(indexed.series[0].smooth).toBe(false)
    expect(indexed.series[1].smooth).toBe(true)
    expect(indexed.series[2].lineStyle).toMatchObject({ width: 5, type: 'solid' })
  })
  it('does not leak merged objects between axes or back into extend', () => {
    const patch = { axisLine: { lineStyle: { width: 4 } } }
    const option = toEChartsOption({ ...chartDemoConfigs.line!, extend: { option: { xAxis: patch } } }, dark)
    expect(option.xAxis.axisLine.lineStyle.width).toBe(4)
    expect(option.yAxis.axisLine.lineStyle.width).toBeUndefined()
    option.xAxis.axisLine.lineStyle.width = 9
    expect(patch.axisLine.lineStyle.width).toBe(4)
    expect(mergeChartOption({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] })
  })
})

describe('Chart differentiation: trading line (T16)', () => {
  const config = chartDemoConfigs.equity!
  it('is a registered type based on area with gradient, baseline and range zoom', () => {
    expect(getChartType('equity')?.base).toBe('area')
    const option = toEChartsOption(applyChartToggles(config, chartPresets.find(preset => preset.type === 'equity')!.toggles), light)
    const series = option.series[0]
    expect(series.areaStyle.color).toMatchObject({ type: 'linear', y2: 1 })
    expect(series.markLine.data[0]).toMatchObject({ yAxis: 10_000_000, name: '원금' })
    expect(series.smooth).toBe(true)
    expect(option.yAxis.scale).toBe(true)
    expect(option.dataZoom.map((zoom: { type: string }) => zoom.type)).toEqual(['slider', 'inside'])
  })
  it('shows profit and loss against the baseline in the tooltip, not by color alone', () => {
    const option = toEChartsOption(config, dark)
    const point = (value: number) => option.tooltip.formatter([{ axisValueLabel: '9/1', marker: '', seriesName: '평가 자산', value }])
    expect(point(10_500_000)).toContain('▲ 이익 +50만원 (+5%)')
    expect(point(9_800_000)).toContain('▼ 손실 -20만원 (-2%)')
  })
  it('summarizes baseline, last value and return rate for screen readers', () => {
    const data = normalizeChartData(config.data, config.names)
    expect(describeChart(config, data)).toMatch(/트레이딩 라인 차트입니다\. 기준 10,000,000원, 마지막 [\d,]+원, 손익률 [+-]/)
  })
})

describe('Chart small completions', () => {
  it('adds a total line to stacked tooltips but not to 100% stacks', () => {
    const stacked = toEChartsOption(chartDemoConfigs['stack-bar']!, dark)
    const text = stacked.tooltip.formatter([{ axisValueLabel: '1분기', marker: '', seriesName: '인건비', value: 12.4 }, { axisValueLabel: '1분기', marker: '', seriesName: '인프라', value: 4.2 }])
    expect(text).toContain('<b>합계 16.6')
    expect(typeof toEChartsOption(chartDemoConfigs['stack-bar-100']!, dark).tooltip.formatter).not.toBe('function')
  })
  it('pins status colors to category names with labels, regardless of order', () => {
    const config = chartDemoConfigs['status-donut']!
    const option = toEChartsOption(config, light)
    const colors = Object.fromEntries(option.series[0].data.map((item: { name: string; itemStyle: { color: string } }) => [item.name, item.itemStyle.color]))
    expect(colors).toEqual({ 완료: statusColors.good, 진행: statusColors.warning, 실패: statusColors.critical })
    expect(option.series[0].label.show).toBe(true)
    expect(option.series[0].label.formatter({ name: '실패', percent: 4.9 })).toBe('실패 · 위험 4.9%')
    const reversed = toEChartsOption({ ...config, data: { format: 'columns', columns: [['state', '실패', '완료'], ['count', 9, 128]] } }, dark)
    expect(reversed.series[0].data[0].itemStyle.color).toBe(statusColors.critical)
    expect(() => toEChartsOption({ ...config, status: { 완료: 'good' } }, dark)).toThrow('진행, 실패')
  })
})
