/** 코어에 내장된 차트 종류 */
export type NovaBuiltinChartType =
  | 'line' | 'spline' | 'step'
  | 'area' | 'area-range' | 'stack-area' | 'stack-area-100'
  | 'bar' | 'bar-range' | 'stack-bar' | 'stack-bar-100'
  | 'pie' | 'donut' | 'gauge'
  | 'scatter' | 'bubble'

/** 내장 종류 + registerChartType()으로 등록한 종류(예: 'equity') */
export type NovaChartType = NovaBuiltinChartType | (string & {})

/** 기준선·임계선 색조. 색만으로 구분하지 않도록 라벨과 점선을 함께 쓴다. */
/** 상태 색(정상·주의·위험). 계열 색으로 재사용하지 않는다. */
export type NovaStatus = 'good' | 'warning' | 'critical'

export type NovaReferenceTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

export interface NovaReferenceLine {
  /** 값 축 기준 값. axis='category'이면 분류 이름 또는 x 값 */
  value: number | string
  label?: string
  tone?: NovaReferenceTone
  /** 기본 'value'(값 축과 평행한 가로선). 'category'는 분류 축 위치의 세로선 */
  axis?: 'value' | 'category'
}

/** 변환 결과에 마지막으로 덮어쓰는 ECharts 원본 옵션. 객체는 깊게 합치고 배열·값은 교체한다. */
export interface NovaChartExtend {
  /** option 최상위에 합친다(예: { tooltip: { formatter } }) */
  option?: Record<string, unknown>
  /** 객체: 보이는 모든 계열에 합친다. 배열: 같은 순서의 계열에 하나씩 합친다. */
  series?: Record<string, unknown> | Record<string, unknown>[]
}

export type ChartValue = string | number | null
export type ChartRow = Record<string, ChartValue>

/** 데이터 입력 3형식. 어느 형식이든 같은 내부 표현으로 정규화된다. */
export type NovaChartData =
  | { format: 'json'; rows: ChartRow[]; keys: NovaChartKeys }
  /** 첫 행이 헤더. 첫 열이 x(분류) */
  | { format: 'rows'; rows: ChartValue[][]; keys?: Partial<NovaChartKeys> }
  /** 각 열의 첫 값이 이름. 첫 열이 x(분류) */
  | { format: 'columns'; columns: ChartValue[][]; keys?: Partial<NovaChartKeys> }

export interface NovaChartKeys {
  /** 분류(가로축) 또는 산점도의 x 값 */
  x: string
  /** 계열 값 키. 범위형은 [하한, 상한] 2개, 산점·버블은 y 1개 */
  value: string[]
  /** 버블 크기 */
  size?: string
  /** 산점·버블에서 점 이름으로 쓸 키(기본: x) */
  label?: string
}

export type NovaChartPalette = 'default' | 'nova' | 'warm' | 'mono'
export type NovaValueFormat = 'number' | 'percent' | 'compact'

export interface NovaChartConfig {
  type: NovaChartType
  data: NovaChartData
  /** 계열 표시 이름. 키 → 이름 */
  names?: Record<string, string>
  title?: { text?: string; subtext?: string; show?: boolean }
  axis?: {
    /** 가로형(축 교체) */
    rotated?: boolean
    tick?: boolean
    line?: boolean
    x?: { name?: string }
    y?: { name?: string; min?: number; max?: number; format?: NovaValueFormat; unit?: string }
  }
  grid?: { show?: boolean }
  legend?: { show?: boolean; position?: 'top' | 'bottom' }
  tooltip?: { show?: boolean; crosshair?: boolean }
  /** 하단 범위 선택기(가로축 확대) */
  range?: { show?: boolean; start?: number; end?: number }
  label?: { show?: boolean }
  mark?: {
    /** 점·막대 강조 모양 */
    emphasis?: boolean
    /** 넓은 막대·큰 점 */
    wide?: boolean
  }
  pie?: { innerRadius?: number; cornerRadius?: number; gap?: boolean; innerLabel?: boolean; outerLabel?: boolean; centerText?: string }
  gauge?: { min?: number; max?: number; unit?: string; label?: boolean }
  a11y?: { pattern?: boolean; description?: string }
  /** 기준선·임계선(markLine). 원형·게이지에서는 무시된다. */
  referenceLines?: NovaReferenceLine[]
  /** 상태 도넛(status-donut): 분류 이름 → 상태. 색은 상태에 고정되고 이름 라벨이 항상 함께 표시된다. */
  status?: Record<string, NovaStatus>
  /** NOVA 설정으로 표현하지 못하는 세부 옵션의 통로. 함수 값을 넣으면 설정은 JSON으로 저장할 수 없다. */
  extend?: NovaChartExtend
  /** 값 변경 전환. NOVA 공통 동작 시간(--nova-motion-duration)을 따르며 기본 켜짐. 동작 줄이기 설정에서는 항상 꺼진다. */
  animation?: boolean
  palette?: NovaChartPalette
}

export interface NovaChartTheme {
  mode: 'dark' | 'light'
  text: string
  muted: string
  border: string
  surface: string
  background: string
  primary: string
  font: string
  /** 전환 시간(ms) */
  motion: number
}

export interface NormalizedSeries { key: string; name: string; values: (number | null)[]; sizes?: (number | null)[] }
export interface NormalizedChartData { categories: string[]; series: NormalizedSeries[]; xValues?: (number | null)[] }
