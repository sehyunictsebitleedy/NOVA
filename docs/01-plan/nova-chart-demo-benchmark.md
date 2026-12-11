# NOVA Chart 데모 벤치마크 — SBChart v2 Demo 분석

> 기준일: 2026-11-30. 조사 대상: [SBChart Demo](https://sbchart.co.kr/demo/line/line) 42개 데모 페이지, 데모 공통 스크립트, 라인 데모의 실제 차트 설정.
> 목적: NOVA Chart `/chart` 기능 데모를 **SBChart 데모의 기능과 구조 수준**에서 맞추고 ECharts 6 기반으로 구현할 범위를 정한다.
> 현재 구현 사실은 [CURRENT_STATUS](../CURRENT_STATUS.md)를 따른다. 차트 코어 방향은 [ADR-006](../02-design/adr/006-nova-chart-harvest-differentiation-svg-debt.md), 기존 자산은 [시각화 자산 인벤토리](nova-viz-asset-inventory.md)를 따른다.
> ⛔ 참고 범위는 기능·정보 구조까지다. SBChart의 코드, 아이콘, 화면 디자인, 샘플 데이터, 문구, 지도 데이터를 복제하지 않는다. NOVA 브랜드·토큰·Vue/Nuxt 구조를 유지한다.

---

## 1. 요약

- SBChart 데모는 **"차트 1개 + 공통 옵션 토글 + 애니메이션 + 색상 스타일 + 코드 보기/복사"** 의 단일 화면을 차트 종류마다 반복한다.
- 토글 하나는 **설정 객체의 한 경로를 부분 갱신하고 다시 그리는 동작**이다(`chart.axis({...}).render()` 형태). 데모 화면은 이 부분 갱신 API를 보여주는 셸이다.
- 코드 보기/복사는 **현재 상태의 설정 객체**를 JSON으로 직렬화해 보여준다. 토글을 바꾸면 코드도 바뀐다.
- NOVA는 같은 동작을 `설정 → ECharts option 변환 → setOption` 구조로 만들면 된다. 41/42종 대부분이 ECharts 6 기본 series로 커버되고, 워드클라우드·간트·지도 경계 데이터만 별도 준비가 필요하다.
- 기존 인벤토리에서 미확인으로 남아 있던 **SBChart 차트 실목록(§2)** 을 이번 조사로 확정했다.

## 2. 데모 정보 구조

### 2-1. 페이지 레이아웃 (데스크톱)

```text
┌ 상단 GNB: 튜토리얼 · API가이드 · Demo · Release Note · 구매 ───────────────┐
├ 좌측 카테고리 트리(접기/펼치기) ┬ 차트명(국문/영문) + 한 줄 설명               │
│  라인형 / 영역형 / 막대형 / …   │ [View Code] [Copy Code]                     │
│  (현재 항목 강조)               │ ┌ 차트 카드 ──────────────────────────────┐ │
│                                 │ │ 차트 (+ 하단 범위 선택기 미니차트)       │ │
│                                 │ └─────────────────────────────────────────┘ │
│                                 │ 차트 옵션: 아이콘 토글 버튼 N개(켜짐 강조)   │
│                                 │ 애니메이션: 세그먼트 버튼(단일 선택)         │
│                                 │ 차트 스타일: 세그먼트 버튼(단일 선택)        │
└─────────────────────────────────┴─────────────────────────────────────────────┘
```

- URL은 `/demo/{카테고리}/{차트}` 이다. 페이지마다 별도 HTML이며 차트 설정은 각 페이지에 들어 있다.
- 플로팅 버튼으로 통합데모·기술문의 진입을 제공한다.

### 2-2. 카테고리와 차트 (8분류 42항목)

| 카테고리 | 항목 | 경로 |
|---|---|---|
| 라인형 | 라인, 스플라인, 스텝 | `line/line`, `line/spline`, `line/step` |
| 영역형 | 영역, 범위 영역, 누적 영역, 누적 영역 100% | `area/area`, `area/areaRange`, `area/stackarea`, `area/stackarea100` |
| 막대형 | 막대, 범위 막대, 누적 막대, 누적 막대 100%, 윙, 브로큰, 박스플롯, 캔들스틱, 히스토그램, 이미지싱글 | `bar/*` |
| 원형 | 도넛, 파이, 게이지, 게이지NEW | `circle/*` |
| 분포형 | 버블, 플롯, 산점도, 포인터, 히트맵, 매트릭스, 트리맵, 워드클라우드, 온톨로지, 선버스트, 벨(정규분포) | `distribution/*` |
| 결합형 | 바+버블+라인 | `combination/bar+bubble+line` |
| 확장형 | 지도, 북한지도, 심전도 | `extend/*` |
| 기타 | 트리, 트리 레디얼, 간트, 레이더, 센키, 픽토리얼 | `etc/*` |

메인 페이지는 "41종"으로 표기한다(데모 메뉴는 42항목, 차이 원인은 미확인).

## 3. 데모 컨트롤 분석

### 3-1. 공통 동작 모델

1. 페이지 로드 시 `chartConfig`(설정 객체) + 데이터로 차트 인스턴스를 만들고 `render()` 한다.
2. 토글 클릭 → 버튼 `active` 상태를 바꾸고, 켜짐/꺼짐 각각에 정해진 **부분 설정**을 병합한 뒤 다시 그린다.
3. 애니메이션·스타일은 같은 그룹 안에서 **단일 선택**(라디오)이다. 선택 시 `global.animation.type` 또는 `global.color.pattern`을 바꾼다.
4. View Code: 현재 사용자 설정(`_userConf`)을 JSON 들여쓰기로 직렬화해 새 창에 보여준다. Copy Code: 같은 JSON에 생성 코드 2줄을 붙여 클립보드에 복사한다.
5. 함수형 옵션(축 눈금 포맷, 커스텀 툴팁)은 JSON 직렬화에서 빠진다 → **코드 보기에 함수가 사라지는 한계**가 있다. NOVA는 함수 옵션을 문자열 템플릿으로 별도 표기해 이 한계를 개선한다.

### 3-2. 라인 데모 옵션 토글 → 설정 경로

라인 데모 기본값: 눈금선·축·격자·툴팁·제목·범위·십자선 **켜짐**, 모양·회전·접근성 **꺼짐**.

| 토글 | SBChart 설정(켜짐 / 꺼짐) | NOVA(ECharts 6) 대응 |
|---|---|---|
| 눈금선 | `axis.{x,y}.tick.line.show`, `tick.outer` | `xAxis/yAxis.axisTick.show` |
| 축 | `axis.{x,y}.domain.show` | `axisLine.show` |
| 격자 | `grid.{x,y}.show` | `xAxis/yAxis.splitLine.show` |
| 툴팁 | `tooltip.show` | `tooltip.show` |
| 제목 | `title.text` 설정 / 빈 문자열 | `title.show` |
| 범위 | `data.datarange.show` (하단 미니 차트 + 핸들, 회전 시 사용 불가) | `dataZoom`(slider, `dataBackground`) + `inside` |
| 십자선 | `global.crosshair.show` | `tooltip.axisPointer.type: 'cross'` |
| 모양 | `extend.point.strokeWidth/strokeStyle`, 막대는 `extend.bar.topRadius` | `symbol`/`symbolSize`/`itemStyle.borderType`, 막대 `borderRadius` |
| 회전 | `axis.rotated` (켜면 범위 토글 해제) | x/y 축 교체(가로형) + `dataZoom` 방향 전환 |
| 접근성 | `global.pattern`, `global.dash` (계열별 무늬·점선) | `aria.enabled` + `aria.decal.show`, 계열별 `lineStyle.type` |

이 밖의 라인 데모 설정: 클릭한 계열만 강조(`global.onclickFocus`), 데이터 라벨 표시(`data.labels`), 특정 점만 다른 무늬(`changePatternSeq`), 커스텀 HTML 툴팁(`tooltip.custom`), 고정 크기 1000×500.
→ NOVA 대응: `emphasis.focus: 'series'`, `label.show`, data item별 `itemStyle`, `tooltip.formatter`, 컨테이너 반응형(고정 크기 대신 `ResizeObserver`).

### 3-3. 차트 종류별 옵션 패널

공통 축 차트(라인·영역·막대·산점 등)는 위 10종을 기본으로 쓰고, 일부 종류는 고유 토글을 추가하거나 대체한다. `*`는 기본 켜짐.

| 차트 | 옵션 토글 | 애니메이션 |
|---|---|---|
| 라인·스플라인·영역 | 눈금선*·축*·격자*·툴팁*·제목*·범위*·십자선*·모양·회전·접근성 | 올라오기/채우기/나타나기 |
| 스텝 | 위에서 모양·접근성 제외 | 같음 |
| 막대·브로큰 | 라인 세트 + 너비 | 올라오기/채우기/믹스/나타나기 |
| 누적 막대(100%) | 눈금선·축·격자·툴팁·제목·십자선·회전·너비·접근성 | 같음 |
| 누적 영역(100%) | 축 세트 + 범례(누적 영역만)·회전·접근성 | 올라오기/채우기/나타나기 |
| 범위 영역 | 축 세트 + 테두리·중간선*·포인터* | — |
| 범위 막대 | 축 세트 + 막대 모양 | — |
| 윙 | 축 세트 + 부제목·윙 모양·선택 항목 | 올라오기/채우기/믹스 |
| 박스플롯 | 축 세트 + 이상치*·평균*·표준·모서리 | — |
| 캔들스틱 | 축 세트 + 캔들 모양·마커·자동 색 | — |
| 히스토그램 | 축 세트 + 막대 모양·너비*·역순·그라데이션 | — |
| 이미지싱글 | 축 세트 + 범례·간격·그라데이션* | — |
| 도넛 | 툴팁*·제목*·부제목*·범례*·간격*·내부 반지름·모서리·내부/외부 라벨·접근성 | 회전/나타나기/믹스 |
| 파이 | 툴팁*·제목*·범례*·간격*·내부/외부 라벨·접근성 | 같음 |
| 게이지 | 툴팁*·제목*·부제목*·범례*·내부 반지름·내부/외부 라벨·접근성 | 같음 |
| 게이지NEW | 눈금*·툴팁*·제목*·라벨*·모양·테두리·바늘*·색 + **범위 슬라이더 3개**(반지름·각도·최소최대) | — |
| 버블 | 축 세트 + 버블 크기 | 나타나기/팝 |
| 산점도 | 축 세트 + 크기 | 나타나기/팝 |
| 플롯 | 축 세트 + 범위*·중심선*·라벨·데이터선 | — |
| 포인터 | 축 세트 + 반지름·심볼* | — |
| 히트맵 | 제목*·눈금*·축*·툴팁*·회전·모서리·간격·시작/끝 색 | — |
| 매트릭스 | 제목*·눈금*·축*·툴팁*·간격*·모서리·투명도·테두리·데이터 테두리·크기·열 추가 | — |
| 트리맵 | 툴팁*·간격·제목*·그룹 제목*·항목 텍스트*·보정·색 | — |
| 워드클라우드 | 제목*·간격·투명도·버튼·색*·굵기*·회전 | — |
| 온톨로지 | 제목*·링크 표시*·현재 링크·화살표·링크 라벨*·반지름 범위·선 굵기·텍스트·거리 | — |
| 선버스트 | 반지름·투명도*·채움 색·라벨*·커스텀 라벨·테두리·폰트 | — |
| 벨(정규분포) | 격자*·곡선*·화살표 라벨*·영역*·평균·다중 분포·그라데이션 | 채우기/나타나기/올라오기 |
| 결합(바+버블+라인) | 축 세트 + 너비·접근성 | — |
| 레이더 | 툴팁*·제목*·범례*·축*·단계*·라벨*·단계 라벨*·접근성 | 올라오기/채우기/나타나기 |
| 센키 | 제목*·노드·간격·정렬·라벨*·박스 테두리·스타일* | — |
| 트리 | 제목*·방향·노드*·노드 크기·링크*·라벨*·스타일* | — |
| 트리 레디얼 | 제목* + 변형 7종(1*·2*) | — |
| 픽토리얼 | 제목*·축·격자 + 변형 3종* | — |
| 지도 | 툴팁*·제목*·패널*·마커·서브차트*·애니메이션* | — |
| 북한지도 | 툴팁*·제목*·패널*·애니메이션* | — |
| 간트·심전도 | 옵션 패널 없음(심전도는 코드 보기도 미제공) | — |

"축 세트" = 눈금선·축·격자·툴팁·제목·십자선(+ 대부분 회전).

### 3-4. 애니메이션·스타일

- 애니메이션 종류: `rise`(올라오기), `fill`(채우기), `mixed`(믹스), `fade`(나타나기), `fan`(회전시키기), `pop`(팝), `circle`. 차트 종류별로 허용 목록이 다르다(§3-3).
- 스타일 4종(트렌드·파스텔·하이브리드·심플): 기본적으로 `global.color.pattern` 팔레트 교체. 윙·매트릭스·트리맵·게이지NEW·선버스트 등은 종류별 전용 색 옵션을 함께 바꾼다.
- 스타일·애니메이션 패널이 모두 없는 차트: 지도류, 트리류, 센키, 워드클라우드, 온톨로지, 픽토리얼, 이미지싱글, 히트맵, 간트, 심전도.
- 스타일만 있고 애니메이션이 없는 차트: 범위 영역·범위 막대·박스플롯·캔들스틱·히스토그램·매트릭스·트리맵·선버스트·포인터·플롯·결합·게이지NEW. 벨은 애니메이션만 있다.

### 3-5. 차트 인스턴스 API (데모에서 사용)

- 생성: `new sb.chart(selector, config)` → `render()`.
- 부분 갱신(체이닝): `global()`, `data()`, `axis()`, `grid()`, `title()`, `tooltip()`, `legend()`, `extend()` → `render()`.
- 기타 메서드: `rerender`, `resize`, `update`, `refreshData`, `addData`, `destroy`, `exportImage`, `getBlob`, `setSelection`, `setDrillDown`, `showSubchart`, `setGaugeValue`, `setHoverEffect`, 지도 마커(`createMapMarker`/`updateMapMarker`), 페인트 객체.
- 설정 최상위 키: `title`, `global`(애니메이션·padding·size·color·crosshair·pattern/dash), `data`(type·json·keys·labels·datarange), `axis`, `legend`, `grid`, `extend`(차트 종류별 세부), `tooltip`.
- 라이선스 검사가 인스턴스에 포함된다(NOVA는 해당 없음).

## 4. NOVA Chart 데모 설계 방향

### 4-1. 구조

```text
packages/chart/                          (@sebit-nova/chart, packages/grid와 같은 Layer 구조)
  shared/types.ts       NovaChartConfig — type · data(rows|columns|json+keys) · axis · legend · tooltip(crosshair) · title · label · range · referenceLines · a11y · animation(켜기·끄기) · palette · extend
  shared/core.ts        toEChartsOption(config, theme) — 순수 함수, 단위 테스트 대상 · registerChartType 등록형 확장(ADR-006 레지스트리) · 내장 확장 equity(T16)
  shared/presets.ts     차트 종류별 기본값 · 허용 토글 · 팔레트 4종 (애니메이션 선택은 D5에 따라 없음)
  app/components/NovaChart.vue   ECharts 6 인스턴스 · 테마 동기화 · resize · dispose (ADR-006 코어 래퍼)
apps/portal/
  app/pages/chart.vue                    /chart?type=line  (UX 갤러리와 같은 쿼리 공유 방식)
  (데모 UI는 Grid와 같이 pages/chart.vue 한 파일에 둔다: 카테고리 트리 · 옵션 패널 · 코드 보기)
  app/data/chart-demo.ts                 NOVA 자체 예시 데이터
```

### 4-2. 데모 화면 요구사항

| # | 요구사항 | 비고 |
|---|---|---|
| D1 | 좌측 카테고리 트리 + 검색, `/chart?type=` 공유 URL | `/ux`와 같은 탐색 패턴 |
| D2 | 차트명·한 줄 설명·NOVA 차트 카드 | NOVA 토큰, 라이트/다크 |
| D3 | 옵션 토글 패널: 차트 종류별 허용 목록과 기본값을 프리셋에서 읽음 | §3-3 표가 프리셋 원본 |
| D4 | 토글 상호 제약을 두지 않는다. 가로형에서도 범위 선택기를 세로축에 붙여 함께 쓴다 | SBChart는 회전 시 범위 사용 불가 |
| D5 | 애니메이션 선택 UI는 두지 않는다. Grid·UX처럼 장식용 등장 효과 없이 값 변경 시 `--nova-motion-duration`(200ms) 전환만 쓴다. 색상 4팔레트 | 2026-11-30 사용자 결정: 동작은 NOVA 다른 메뉴(Grid) 기준 |
| D6 | 코드 탭: **NOVA 설정**과 **변환된 ECharts option**을 모두 표시, 복사 버튼 | SBChart 대비 개선: 함수 옵션도 표기 |
| D7 | 접근성 토글: decal 무늬·점선·`aria` 설명문, 키보드로 모든 토글 조작 | 토글은 `aria-pressed` 버튼 |
| D8 | 반응형: 고정 크기 대신 컨테이너 크기 추종, 모바일에서는 옵션 패널을 차트 아래로 | — |
| D9 | 이미지 내보내기(PNG/SVG) 버튼 | ECharts `getDataURL`, SBChart `exportImage` 대응 |
| D10 | NOVA 차별화 탭(AI 워크플로우·트레이딩 라인·온톨로지)을 같은 갤러리의 별도 카테고리로 | ADR-006 T15~T17. 2026-12-11: "NOVA 차별화" 카테고리에 T16 트레이딩 라인(`equity`, 등록형 확장) 구현. T15·T17은 실자산 엔진이 Vue Flow라 자산 이관 후 추가 |

### 4-3. 차트 종류 대응과 단계

| 단계 | 범위 | ECharts 6 대응 메모 |
|---|---|---|
| 1차 | 라인·스플라인·스텝, 영역·누적·누적100%·범위 영역, 막대·누적·누적100%·범위 막대, 도넛·파이·게이지, 산점·버블 | 기본 series. 100% 누적·범위는 `core.ts` 데이터 변환 |
| 2차 | 결합, 윙, 브로큰, 박스플롯, 캔들스틱, 히스토그램, 레이더, 히트맵, 매트릭스, 트리맵, 선버스트, 센키, 트리·레디얼, 픽토리얼·이미지싱글, 벨 | 브로큰 = 축 끊김(axis break), 매트릭스 = matrix 좌표계, 벨·히스토그램 = 통계 계산 |
| 3차 | 지도(시·도/시·군·구), 간트, 워드클라우드, 심전도(실시간), 온톨로지 | 지도 = 공공 경계 GeoJSON(ADR-004), 간트 = `custom` series, 워드클라우드 = 확장 플러그인 검토, 실시간 = `appendData`/주기 갱신 |

> 1차 구현(2026-11-30): `packages/chart`, `/chart`. 애니메이션은 Grid 기준으로 선택 UI 없이 공통 200ms 전환만 쓰고, 색상은 색약 검증을 통과한 기본·NOVA·웜·단색 4종으로 정했다.

1차 완료 기준: 1차 차트 전부가 §3-2 라인 세트 토글·색상·코드 보기·라이트/다크에서 동작하고(애니메이션은 D5 공통 전환), `toEChartsOption` 단위 테스트(`npm test`)와 `/chart` 브라우저 테스트(`npm run test:chart`)가 통과한다.

> 설계 보완(2026-12-11): ADR-006 §1 등록형 레지스트리(`registerChartType`), 인벤토리 §4-A·§4-B 기준선·임계선(`referenceLines` → markLine), §4-1 `extend` 통로, D10 T16 트레이딩 라인, `/chart` 브라우저 테스트를 추가했다. 같은 날 PROVE `DonutChart` 상태 분할을 등록형 확장 `status-donut`(상태 색을 분류 이름에 고정 + 이름 라벨, dataviz 검증 CVD ΔE 8.9·일반 시야 26.4)으로, 누적 툴팁 합계, 래퍼 내부 로딩 화면, 데모 SVG/Canvas 렌더러 전환을 추가했다. 인벤토리 §4-B의 "애니메이션 도넛(순차 등장)"은 D5 결정에 따라 제공하지 않는다(필요하면 `extend.series`로 animationDelay 지정).

## 5. 확인하지 못한 것

- SBChart API 가이드 본문(옵션 전체 스키마·이벤트 콜백 목록): 페이지가 동적 로딩이라 이번 조사에서 읽지 않았다. 데모 동작 재현에는 필요하지 않다.
- 각 차트 종류별 고유 토글의 정확한 켜짐/꺼짐 값은 라인 데모 외에는 토글 이름 수준만 확인했다. 2차·3차 착수 시 해당 데모를 차트별로 재확인한다.
- 소개 PDF(2022): 텍스트 추출 도구 부재로 미확인.

## Sources

- https://sbchart.co.kr/demo/line/line (라인 데모 설정·화면, 2026-11-30 브라우저 확인)
- https://sbchart.co.kr/demo/** 42개 데모 페이지 옵션·애니메이션·스타일 목록
- https://sbchart.co.kr/SBChart_new/js/demo.js (토글·애니메이션·스타일·코드 보기 동작)
- https://sbchart.co.kr/ , https://sbchart.co.kr/tutorial (데이터 형식·튜토리얼 구성)
- https://www.softbowl.co.kr/front/solution/sbchart.do (제품 소개)
