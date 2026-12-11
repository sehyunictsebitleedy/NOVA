import type { NovaChartConfig, NovaChartPalette, NovaChartType } from './types'

export type ChartToggleId =
  | 'tick' | 'axis' | 'grid' | 'tooltip' | 'title' | 'legend' | 'range' | 'crosshair'
  | 'shape' | 'rotate' | 'width' | 'labels' | 'a11y' | 'reference'
  | 'innerRadius' | 'cornerRadius' | 'gap' | 'innerLabel' | 'outerLabel' | 'pointer' | 'gaugeLabel'

export type ChartCategoryId = 'line' | 'area' | 'bar' | 'circle' | 'distribution' | 'nova'

interface ToggleSpec { label: string; icon: string; description: string; apply: (config: NovaChartConfig, on: boolean) => void }

/** 토글 하나 = 설정의 정해진 경로 하나. 켜짐/꺼짐 모두 명시적으로 쓴다(누적 적용해도 결과가 같다). */
export const chartToggles: Record<ChartToggleId, ToggleSpec> = {
  tick: { label: '눈금', icon: 'i-ph-ruler', description: '축 눈금 표시', apply: (c, on) => { c.axis = { ...c.axis, tick: on } } },
  axis: { label: '축선', icon: 'i-ph-chart-line-up', description: '가로·세로 축선 표시', apply: (c, on) => { c.axis = { ...c.axis, line: on } } },
  grid: { label: '격자', icon: 'i-ph-grid-four', description: '값 기준 격자선', apply: (c, on) => { c.grid = { ...c.grid, show: on } } },
  tooltip: { label: '툴팁', icon: 'i-ph-chat-centered-text', description: '마우스·포커스 시 값 표시', apply: (c, on) => { c.tooltip = { ...c.tooltip, show: on } } },
  title: { label: '제목', icon: 'i-ph-text-t', description: '차트 제목', apply: (c, on) => { c.title = { ...c.title, show: on } } },
  legend: { label: '범례', icon: 'i-ph-list-bullets', description: '계열 이름 목록', apply: (c, on) => { c.legend = { ...c.legend, show: on } } },
  range: { label: '범위', icon: 'i-ph-arrows-out-line-horizontal', description: '하단 범위 선택기로 구간 확대', apply: (c, on) => { c.range = { start: 0, end: 70, ...c.range, show: on } } },
  crosshair: { label: '십자선', icon: 'i-ph-crosshair', description: '가로·세로 기준선과 축 값', apply: (c, on) => { c.tooltip = { ...c.tooltip, crosshair: on } } },
  shape: { label: '모양', icon: 'i-ph-shapes', description: '점·막대 강조 모양', apply: (c, on) => { c.mark = { ...c.mark, emphasis: on } } },
  rotate: { label: '가로형', icon: 'i-ph-arrows-clockwise', description: '축을 바꿔 가로로 표시', apply: (c, on) => { c.axis = { ...c.axis, rotated: on } } },
  width: { label: '굵게', icon: 'i-ph-arrows-out-simple', description: '막대 너비·점 크기 확대', apply: (c, on) => { c.mark = { ...c.mark, wide: on } } },
  labels: { label: '값 표시', icon: 'i-ph-number-square-one', description: '데이터 값 라벨', apply: (c, on) => { c.label = { ...c.label, show: on } } },
  a11y: { label: '접근성', icon: 'i-ph-wheelchair', description: '계열별 무늬·선 모양으로 색 없이 구분', apply: (c, on) => { c.a11y = { ...c.a11y, pattern: on } } },
  innerRadius: { label: '두께', icon: 'i-ph-circle-half', description: '도넛 고리를 얇게', apply: (c, on) => { c.pie = { ...c.pie, innerRadius: on ? 64 : 52 } } },
  cornerRadius: { label: '둥근 끝', icon: 'i-ph-circle-dashed', description: '조각 모서리 둥글게', apply: (c, on) => { c.pie = { ...c.pie, cornerRadius: on ? 8 : 0 } } },
  gap: { label: '간격', icon: 'i-ph-pause', description: '조각 사이 간격', apply: (c, on) => { c.pie = { ...c.pie, gap: on } } },
  innerLabel: { label: '비율', icon: 'i-ph-percent', description: '조각 안 비율 표시', apply: (c, on) => { c.pie = { ...c.pie, innerLabel: on } } },
  outerLabel: { label: '이름', icon: 'i-ph-tag', description: '조각 바깥 이름 표시', apply: (c, on) => { c.pie = { ...c.pie, outerLabel: on } } },
  pointer: { label: '바늘', icon: 'i-ph-gauge', description: '게이지 바늘', apply: (c, on) => { c.mark = { ...c.mark, emphasis: on } } },
  reference: { label: '기준선', icon: 'i-ph-minus', description: '목표·임계·원금 기준선(markLine)', apply: (c, on) => { if (!on) c.referenceLines = [] } },
  gaugeLabel: { label: '눈금값', icon: 'i-ph-number-circle-one', description: '게이지 눈금 숫자', apply: (c, on) => { c.gauge = { ...c.gauge, label: on } } },
}

export const chartCategories: { id: ChartCategoryId; label: string }[] = [
  { id: 'line', label: '라인' }, { id: 'area', label: '영역' }, { id: 'bar', label: '막대' },
  { id: 'circle', label: '원형' }, { id: 'distribution', label: '분포' },
  { id: 'nova', label: 'NOVA 차별화' },
]

export interface ChartDemoPreset {
  type: NovaChartType
  category: ChartCategoryId
  title: string
  description: string
  /** 노출 토글 → 기본값 */
  toggles: Partial<Record<ChartToggleId, boolean>>
  palettes: NovaChartPalette[]
}

const axisSet = { tick: true, axis: true, grid: true, tooltip: true, title: true, crosshair: false } as const
const allPalettes: NovaChartPalette[] = ['default', 'nova', 'warm', 'mono']
const multiPalettes: NovaChartPalette[] = ['default', 'nova', 'warm']

export const chartPresets: ChartDemoPreset[] = [
  { type: 'line', category: 'line', title: '라인', description: '시간에 따른 변화를 선으로 이어 추세를 보여줍니다.', toggles: { ...axisSet, range: true, crosshair: true, shape: false, rotate: false, labels: false, reference: false, a11y: false }, palettes: allPalettes },
  { type: 'spline', category: 'line', title: '스플라인', description: '점 사이를 부드러운 곡선으로 이어 흐름을 강조합니다.', toggles: { ...axisSet, legend: true, range: false, crosshair: true, shape: false, rotate: false, a11y: false }, palettes: multiPalettes },
  { type: 'step', category: 'line', title: '스텝', description: '값이 구간 단위로 바뀌는 상태 변화를 계단으로 보여줍니다.', toggles: { ...axisSet, range: false, crosshair: false, rotate: false, a11y: false }, palettes: allPalettes },
  { type: 'area', category: 'area', title: '영역', description: '선 아래를 채워 변화의 양감을 함께 보여줍니다.', toggles: { ...axisSet, range: false, crosshair: true, shape: false, rotate: false, a11y: false }, palettes: allPalettes },
  { type: 'area-range', category: 'area', title: '범위 영역', description: '최솟값과 최댓값 사이의 폭을 띠로 보여줍니다.', toggles: { ...axisSet, crosshair: true, shape: false, rotate: false }, palettes: allPalettes },
  { type: 'stack-area', category: 'area', title: '누적 영역', description: '계열을 쌓아 전체 합계와 구성을 함께 보여줍니다.', toggles: { ...axisSet, legend: true, crosshair: true, rotate: false, a11y: false }, palettes: multiPalettes },
  { type: 'stack-area-100', category: 'area', title: '누적 영역 100%', description: '분류마다 합계를 100%로 맞춰 구성비 변화를 보여줍니다.', toggles: { ...axisSet, legend: true, crosshair: true, rotate: false, a11y: false }, palettes: multiPalettes },
  { type: 'bar', category: 'bar', title: '막대', description: '항목별 크기를 막대 길이로 비교합니다.', toggles: { ...axisSet, legend: true, range: false, shape: false, rotate: false, width: false, labels: false, a11y: false }, palettes: multiPalettes },
  { type: 'bar-range', category: 'bar', title: '범위 막대', description: '항목별 시작값과 끝값의 구간을 막대로 보여줍니다.', toggles: { ...axisSet, shape: false, rotate: true, width: false, labels: false }, palettes: allPalettes },
  { type: 'stack-bar', category: 'bar', title: '누적 막대', description: '항목의 합계와 구성 요소를 한 막대에 쌓아 비교합니다.', toggles: { ...axisSet, legend: true, rotate: false, width: false, labels: false, a11y: false }, palettes: multiPalettes },
  { type: 'stack-bar-100', category: 'bar', title: '누적 막대 100%', description: '항목마다 100%로 맞춰 구성비를 비교합니다.', toggles: { ...axisSet, legend: true, rotate: true, width: false, labels: false, a11y: false }, palettes: multiPalettes },
  { type: 'donut', category: 'circle', title: '도넛', description: '전체 대비 비중을 고리로 보여주고 가운데에 합계를 둡니다.', toggles: { tooltip: true, title: true, legend: true, gap: true, innerRadius: false, cornerRadius: false, innerLabel: false, outerLabel: false, a11y: false }, palettes: multiPalettes },
  { type: 'pie', category: 'circle', title: '파이', description: '전체를 조각으로 나눠 구성비를 보여줍니다.', toggles: { tooltip: true, title: true, legend: true, gap: true, cornerRadius: false, innerLabel: true, outerLabel: false, a11y: false }, palettes: multiPalettes },
  { type: 'status-donut', category: 'circle', title: '상태 도넛', description: '완료·진행·실패 같은 상태를 고정 색(정상·주의·위험)과 이름 라벨로 함께 보여줍니다(PROVE DonutChart 흡수, 등록형 확장).', toggles: { tooltip: true, title: true, legend: true, gap: true, innerRadius: false, cornerRadius: false, a11y: false }, palettes: [] },
  { type: 'gauge', category: 'circle', title: '게이지', description: '목표 범위 안에서 현재 값의 위치를 보여줍니다.', toggles: { tooltip: true, title: true, tick: true, gaugeLabel: true, pointer: false }, palettes: allPalettes },
  { type: 'scatter', category: 'distribution', title: '산점도', description: '두 수치의 관계와 분포를 점으로 보여줍니다.', toggles: { tick: true, axis: true, grid: true, tooltip: true, title: true, legend: true, crosshair: false, shape: false, width: false, labels: false, a11y: false }, palettes: multiPalettes },
  { type: 'bubble', category: 'distribution', title: '버블', description: '두 수치의 관계에 세 번째 수치를 원 크기로 더합니다.', toggles: { tick: true, axis: true, grid: true, tooltip: true, title: true, legend: true, crosshair: false, width: false, labels: false, a11y: false }, palettes: multiPalettes },
  { type: 'equity', category: 'nova', title: '트레이딩 라인', description: '자산 곡선에 원금 기준선·범위 확대·손익 툴팁을 더한 금융 인터랙션 라인입니다(Stock SkEquityChart 동작 흡수, 등록형 확장).', toggles: { tick: true, axis: true, grid: true, tooltip: true, title: true, range: true, crosshair: true, reference: true, a11y: false }, palettes: allPalettes },
]

/** 토글 상태를 기본 설정에 적용한 새 설정을 만든다. 원본은 바꾸지 않는다. */
export function applyChartToggles(base: NovaChartConfig, state: Partial<Record<ChartToggleId, boolean>>): NovaChartConfig {
  const config: NovaChartConfig = structuredClone(base)
  for (const [id, on] of Object.entries(state) as [ChartToggleId, boolean][]) chartToggles[id]?.apply(config, on)
  return config
}
