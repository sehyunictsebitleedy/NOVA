import type { NovaChartConfig } from '@sebit-nova/chart/types'

/** NOVA 데모 전용 생성 예시 데이터. 실제 운영 수치가 아니다. */
const months = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월']

const monthlyCalls = months.map((month, index) => ({ month, calls: [182, 196, 214, 208, 236, 251, 247, 268, 281, 276, 302, 318][index]! }))

const latencyRows: (string | number)[][] = [
  ['month', 'nexus', 'sentinel', 'apion'],
  ...months.map((month, index) => [month, [142, 138, 131, 129, 124, 120, 126, 118, 115, 112, 109, 106][index]!, [98, 102, 97, 95, 99, 93, 90, 92, 88, 86, 87, 84][index]!, [176, 171, 165, 168, 158, 152, 149, 151, 144, 140, 137, 133][index]!]),
]

const inquiries = months.map((month, index) => ({
  month,
  web: [420, 446, 470, 458, 492, 510, 498, 524, 541, 556, 572, 590][index]!,
  mobile: [310, 334, 362, 381, 405, 432, 451, 470, 498, 517, 540, 566][index]!,
  phone: [260, 248, 241, 236, 228, 219, 214, 205, 198, 190, 184, 176][index]!,
}))

const departments = ['개발팀', '운영팀', '보안팀', '재무팀', '인사팀', '영업팀']
const tasks = departments.map((dept, index) => ({ dept, received: [148, 126, 92, 74, 58, 110][index]!, done: [131, 120, 85, 70, 51, 97][index]! }))

const quarters = ['1분기', '2분기', '3분기', '4분기']
const costs = quarters.map((quarter, index) => ({ quarter, people: [12.4, 12.9, 13.1, 13.6][index]!, infra: [4.2, 4.8, 5.3, 5.1][index]!, license: [2.1, 2.1, 2.6, 2.4][index]! }))

const hours = ['0시', '2시', '4시', '6시', '8시', '10시', '12시', '14시', '16시', '18시', '20시', '22시']
const responseRange = hours.map((hour, index) => ({ hour, min: [62, 58, 55, 60, 84, 96, 102, 98, 94, 88, 76, 68][index]!, max: [118, 104, 96, 112, 186, 224, 241, 230, 212, 198, 160, 132][index]! }))

const leadTime = [
  { task: '신규 계정', from: 1, to: 3 }, { task: '권한 변경', from: 1, to: 2 }, { task: '서버 증설', from: 4, to: 9 },
  { task: '보안 점검', from: 3, to: 7 }, { task: '데이터 추출', from: 2, to: 5 }, { task: '장애 분석', from: 1, to: 6 },
]

const instances = [
  { name: 'api-01', cpu: 42, prod: 118, stage: null }, { name: 'api-02', cpu: 55, prod: 131, stage: null }, { name: 'api-03', cpu: 63, prod: 149, stage: null },
  { name: 'api-04', cpu: 71, prod: 176, stage: null }, { name: 'api-05', cpu: 38, prod: 104, stage: null }, { name: 'api-06', cpu: 82, prod: 214, stage: null },
  { name: 'api-07', cpu: 49, prod: 126, stage: null }, { name: 'api-08', cpu: 77, prod: 192, stage: null }, { name: 'stg-01', cpu: 24, prod: null, stage: 92 },
  { name: 'stg-02', cpu: 31, prod: null, stage: 99 }, { name: 'stg-03', cpu: 46, prod: null, stage: 121 }, { name: 'stg-04', cpu: 58, prod: null, stage: 143 },
]

const services = [
  { name: 'Nexus', users: 18, score: 4.3, calls: 320 }, { name: 'Sentinel', users: 12, score: 4.1, calls: 210 }, { name: 'API-On', users: 26, score: 3.9, calls: 540 },
  { name: 'Origin', users: 9, score: 4.5, calls: 120 }, { name: 'Canvas', users: 15, score: 3.7, calls: 180 }, { name: 'Insight', users: 21, score: 4.0, calls: 260 },
]

/** 60거래일 자산 곡선. 정해진 식으로 만든 예시이며 실제 투자 성과가 아니다. */
const equity = Array.from({ length: 60 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 8, 1 + Math.floor(day / 5) * 7 + (day % 5)))
  const value = 10_000_000 * (1 + 0.0016 * day + 0.035 * Math.sin(day / 4.2) - 0.022 * Math.sin(day / 9.5 + 1.1))
  return { date: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`, equity: Math.round(value / 1000) * 1000 }
})

export const chartDemoConfigs: Record<string, NovaChartConfig> = {
  line: {
    type: 'line', title: { text: '월별 API 호출', subtext: '단위: 만 건' },
    data: { format: 'json', rows: monthlyCalls, keys: { x: 'month', value: ['calls'] } },
    names: { calls: 'API 호출' }, axis: { y: { unit: '만' } },
    referenceLines: [{ value: 260, label: '월 목표', tone: 'warning' }],
    a11y: { description: '1월 182만 건에서 12월 318만 건으로 꾸준히 증가한 월별 API 호출 추이입니다.' },
  },
  spline: {
    type: 'spline', title: { text: '서비스별 평균 응답 시간', subtext: '단위: ms' },
    data: { format: 'rows', rows: latencyRows }, names: { nexus: 'Nexus', sentinel: 'Sentinel', apion: 'API-On' }, axis: { y: { unit: 'ms' } },
  },
  step: {
    type: 'step', title: { text: '동시 처리 한도 변경', subtext: '단위: 건' },
    data: { format: 'columns', columns: [['week', '1주', '2주', '3주', '4주', '5주', '6주', '7주', '8주'], ['limit', 200, 200, 260, 260, 260, 320, 320, 400]] },
    names: { limit: '처리 한도' }, axis: { y: { min: 0 } },
  },
  area: {
    type: 'area', title: { text: '월별 API 호출', subtext: '단위: 만 건' },
    data: { format: 'json', rows: monthlyCalls, keys: { x: 'month', value: ['calls'] } }, names: { calls: 'API 호출' }, axis: { y: { unit: '만' } },
  },
  'area-range': {
    type: 'area-range', title: { text: '시간대별 응답 시간 범위', subtext: '최소~최대 · 단위: ms' },
    data: { format: 'json', rows: responseRange, keys: { x: 'hour', value: ['min', 'max'] } }, names: { 'min~max': '응답 시간' }, axis: { y: { unit: 'ms' } },
  },
  'stack-area': {
    type: 'stack-area', title: { text: '채널별 문의 접수', subtext: '단위: 건' },
    data: { format: 'json', rows: inquiries, keys: { x: 'month', value: ['web', 'mobile', 'phone'] } }, names: { web: '웹', mobile: '모바일', phone: '전화' },
  },
  'stack-area-100': {
    type: 'stack-area-100', title: { text: '채널별 문의 구성비' },
    data: { format: 'json', rows: inquiries, keys: { x: 'month', value: ['web', 'mobile', 'phone'] } }, names: { web: '웹', mobile: '모바일', phone: '전화' },
  },
  bar: {
    type: 'bar', title: { text: '부서별 요청 처리', subtext: '단위: 건' },
    data: { format: 'json', rows: tasks, keys: { x: 'dept', value: ['received', 'done'] } }, names: { received: '접수', done: '완료' },
  },
  'bar-range': {
    type: 'bar-range', title: { text: '업무별 처리 소요일', subtext: '최소~최대 · 단위: 일' },
    data: { format: 'json', rows: leadTime, keys: { x: 'task', value: ['from', 'to'] } }, names: { 'from~to': '소요일' }, axis: { rotated: true, y: { unit: '일', min: 0 } },
  },
  'stack-bar': {
    type: 'stack-bar', title: { text: '분기별 운영 비용', subtext: '단위: 억 원' },
    data: { format: 'json', rows: costs, keys: { x: 'quarter', value: ['people', 'infra', 'license'] } }, names: { people: '인건비', infra: '인프라', license: '라이선스' }, axis: { y: { unit: '억' } },
  },
  'stack-bar-100': {
    type: 'stack-bar-100', title: { text: '분기별 비용 구성비' },
    data: { format: 'json', rows: costs, keys: { x: 'quarter', value: ['people', 'infra', 'license'] } }, names: { people: '인건비', infra: '인프라', license: '라이선스' },
  },
  donut: {
    type: 'donut', title: { text: '요청 유형 비중', subtext: '이번 달 · 단위: 건' },
    data: { format: 'columns', columns: [['type', '계정·권한', '장애 문의', '데이터 요청', '기능 개선', '기타'], ['count', 412, 268, 196, 143, 61]] }, names: { count: '요청 수' },
  },
  pie: {
    type: 'pie', title: { text: '장애 원인 분류', subtext: '최근 90일' },
    data: { format: 'columns', columns: [['cause', '설정 변경', '외부 연동', '용량 부족', '배포 오류', '기타'], ['count', 18, 12, 9, 7, 4]] }, names: { count: '장애 수' },
  },
  'status-donut': {
    type: 'status-donut', title: { text: '검증 진행 현황', subtext: '이번 주 · 단위: 건' },
    data: { format: 'columns', columns: [['state', '완료', '진행', '실패'], ['count', 128, 46, 9]] }, names: { count: '검증 수' },
    status: { 완료: 'good', 진행: 'warning', 실패: 'critical' },
  },
  gauge: {
    type: 'gauge', title: { text: '서비스 가용률', subtext: '이번 달 목표 99.5%' },
    data: { format: 'json', rows: [{ name: '가용률', value: 99.62 }], keys: { x: 'name', value: ['value'] } }, gauge: { min: 98, max: 100, unit: '%' },
  },
  scatter: {
    type: 'scatter', title: { text: 'CPU 사용률과 응답 시간' },
    data: { format: 'json', rows: instances, keys: { x: 'cpu', value: ['prod', 'stage'], label: 'name' } }, names: { prod: '운영', stage: '검증' },
    axis: { x: { name: 'CPU(%)' }, y: { name: '응답(ms)', unit: 'ms' } },
  },
  bubble: {
    type: 'bubble', title: { text: '서비스 사용자와 만족도', subtext: '원 크기: 월 호출(만 건)' },
    data: { format: 'json', rows: services, keys: { x: 'users', value: ['score'], size: 'calls', label: 'name' } }, names: { score: '서비스', calls: '월 호출(만 건)' },
    axis: { x: { name: '사용자(천 명)' }, y: { name: '만족도', min: 3.4, max: 4.8 } },
  },
  equity: {
    type: 'equity', title: { text: '모의 운용 자산 곡선', subtext: '60거래일 · 생성 예시 데이터' },
    data: { format: 'json', rows: equity, keys: { x: 'date', value: ['equity'] } },
    names: { equity: '평가 자산' }, axis: { y: { format: 'compact', unit: '원' } },
    range: { start: 30, end: 100 },
    referenceLines: [{ value: 10_000_000, label: '원금', tone: 'warning' }],
  },
}
