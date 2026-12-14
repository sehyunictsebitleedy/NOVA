# NOVA Chart

2026-12-14 문서 확인: Chart 코어 1차는 [운영 `/chart`](http://1.201.110.199:8080/chart)에 배포되어 있습니다. `/chart`에서 생성 예시 데이터로 차트 18종, 옵션 토글, 색상, 기준선, 렌더러 전환, 이미지 저장을 직접 확인합니다. SoftBowl SBChart 데모의 기능과 탐색 구조를 참고했고(코드·디자인·데이터는 쓰지 않음), 화면은 Grid·UX와 같은 NOVA 레이아웃을 따릅니다.

## 실행

Node.js 24 이상에서 루트 `npm.cmd ci`, `npm.cmd run dev` 후 http://127.0.0.1:4000/chart 를 엽니다. `?type=bar`처럼 차트 종류를 URL로 공유할 수 있습니다. 외부 API 키 없이 동작합니다.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
# 서버를 실행한 상태의 별도 터미널
npm.cmd run test:chart
```

Playwright 브라우저가 없으면 `$env:NOVA_BROWSER_CHANNEL="msedge"`로 설치된 Edge를 씁니다(`test:ux`, `test:grid`도 같음). 캡처와 내보낸 파일은 Git에서 제외한 `test-artifacts/chart`에 저장합니다.

## 구성

| 계층 | 위치 | 책임 |
|---|---|---|
| 엔진 | `echarts` 6.1.0 (모듈 단위 등록, SVG·Canvas 렌더러) | 렌더링, 범위 확대, 접근성 무늬 |
| NOVA 변환 | `packages/chart/shared/core.ts` | NOVA 설정 → ECharts option 순수 함수, 데이터 정규화, 팔레트, 기준선, `extend`, 등록형 확장 |
| 프리셋 | `packages/chart/shared/presets.ts` | 차트별 노출 토글·기본값·허용 팔레트, 카테고리 |
| Vue 렌더러 | `packages/chart/app/components/NovaChart.vue` | 인스턴스 생성·정리, 테마 동기화, 크기 추종, 로딩·오류, `@select`, 이미지 저장 |
| 데모 앱 | `apps/portal/app/pages/chart.vue`, `app/data/chart-demo.ts` | 카테고리 탐색, 옵션 패널, 코드·API 탭, 예시 데이터 |

`@sebit-nova/chart` Layer는 UX Layer를 상속하며 Portal은 Grid·Chart Layer를 상속합니다. 내부 npm workspace로만 사용합니다. 설계 근거는 [ADR-006](../02-design/adr/006-nova-chart-harvest-differentiation-svg-debt.md), [시각화 자산 인벤토리](../01-plan/nova-viz-asset-inventory.md), [Chart 데모 벤치마크](../01-plan/nova-chart-demo-benchmark.md)입니다.

## 이번에 구현한 기능

| 기능군 | 동작 |
|---|---|
| 차트 18종 | 라인·스플라인·스텝, 영역·범위 영역·누적 영역·누적 100%, 막대·범위 막대·누적 막대·누적 100%, 도넛·파이·상태 도넛·게이지, 산점도·버블, 트레이딩 라인(NOVA 차별화 T16) |
| 데이터 | json(rows + keys)·rows(첫 행 헤더)·columns(열 첫 값이 이름) 3형식, 숫자가 아닌 값은 결측 |
| 옵션 토글 | 눈금·축선·격자·툴팁·제목·범례·범위·십자선·모양·가로형·굵게·값 표시·기준선·접근성, 원형 두께·둥근 끝·간격·비율·이름, 게이지 바늘·눈금값. 토글끼리 제약 없음(가로형에서도 범위 선택기 사용) |
| 색상 | 기본·NOVA·웜·단색 4종(라이트/다크 각각 색약 검증). 상태 도넛은 정상·주의·위험 색을 분류 이름에 고정하고 이름 라벨을 항상 표시 |
| 기준선 | `referenceLines`: 목표·임계·원금 점선 + 라벨, 가로형이면 축 자동 전환 |
| 확장 | `extend`(ECharts 원본 옵션 깊은 합치기), `registerChartType`(새 차트 종류 등록) |
| 동작 | Grid·UX와 같이 장식용 등장 효과 없음, 값 변경 시 `--nova-motion-duration`(200ms) 전환, 동작 줄이기 설정 존중 |
| 접근성 | 계열별 무늬·선 모양, 한국어 화면 읽기 요약, 토글 `aria-pressed`, 데이터 표 보기 |
| 내보내기 | PNG(테마 배경 채움)·SVG 저장. SVG 폰트 따옴표 처리 오류를 수정해 XML 유효성과 PNG 변환을 확인했습니다. Canvas 렌더러에서는 SVG 저장 비활성화 |
| 개발자 사용 | 사용 코드(NOVA 설정 + 변환된 ECharts option, 함수는 `[함수]` 표기), 공개 API, 등록 예시 |

## 공개 계약

```ts
interface NovaChartConfig {
  type: NovaChartType            // 내장 16종 또는 등록한 이름(equity, status-donut …)
  data: NovaChartData            // json | rows | columns
  names?: Record<string, string>
  title?, axis?, grid?, legend?, tooltip?, range?, label?, mark?, pie?, gauge?, a11y?
  referenceLines?: { value: number | string; label?: string; tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger'; axis?: 'value' | 'category' }[]
  status?: Record<string, 'good' | 'warning' | 'critical'>   // status-donut
  extend?: { option?: Record<string, unknown>; series?: Record<string, unknown> | Record<string, unknown>[] }
  animation?: boolean
  palette?: 'default' | 'nova' | 'warm' | 'mono'
}
```

```vue
<NovaChart :config="config" :height="420" renderer="svg" label="월별 API 호출" @select="onSelect" />
```

- `toEChartsOption(config, theme)`: 같은 입력이면 같은 출력. 순서는 내장(또는 등록 종류의 base) 변환 → 등록 종류의 `build` → `extend`.
- `registerChartType(type, { label, base?, modules?, build, describe? })`: 내장 이름·중복·잘못된 이름은 거부하고 해제 함수를 반환합니다. `modules`는 NovaChart가 렌더 전에 `use()`로 등록합니다.
- ref 메서드: `toImage('png' | 'svg')`, `getOption()`.

## 검증

- 단위 테스트 `tests/chart.test.ts`: 데이터 형식, 변환 결정성, 100% 누적, 가로형·범위, 범위형, 접근성, 전 프리셋 양 테마, 오류 메시지, 토글, 서식, 동작 시간, 화면 읽기 요약, 등록형 확장, 기준선, `extend`, 트레이딩 라인, 상태 도넛, 누적 합계.
- 브라우저 테스트 `tests/chart-browser.cjs`: 18종 렌더링, 기준선·가로형·기본값·색상·데이터 표·PNG/SVG 저장·다운로드 SVG의 XML 파싱 유효성, SVG/Canvas 전환 후 클릭 이벤트, 손익 툴팁, 코드·API 탭, 검색, 6개 화면 폭, 라이트/다크, 모바일 메뉴, 실행·hydration 오류 없음.

## 아직 아닌 것

- 2차 차트(결합·윙·브로큰·박스플롯·캔들스틱·히스토그램·레이더·히트맵·매트릭스·트리맵·선버스트·센키·트리·픽토리얼·벨), 3차(지도·간트·워드클라우드·실시간·온톨로지).
- 차별화 T15 AI 워크플로우·T17 온톨로지 그래프: 실자산 엔진이 Vue Flow(Nexus·Sentinel)라 자산 이관 후 추가.
- 손코딩 SVG 부채(Sentinel·API-On·Nexus) 실제 교체, 실서비스 데이터·Grid 연동.
- 알려진 문제: `test:ux` 날짜 단계는 `NovaDatePicker`가 `reference-date` 대신 오늘이 있는 달을 열어 2026-12 이후 실패한다(UX 컴포넌트 기존 문제, 미수정).
