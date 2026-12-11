# NOVA Chart

Vue/Nuxt 공통 Chart Layer입니다. NOVA 설정(`NovaChartConfig`)을 순수 함수 `toEChartsOption`으로 ECharts 6 옵션으로 변환하고, `NovaChart` 컴포넌트가 테마 동기화·크기 추종·정리를 담당합니다.

설계 근거와 데모 범위는 [Chart 데모 벤치마크](../../docs/01-plan/nova-chart-demo-benchmark.md)를 참고하세요.

## 확장 지점

- `referenceLines`: 목표·임계·원금 기준선(markLine). 점선과 라벨을 함께 그린다.
- `extend`: `{ option, series }`를 변환 결과에 마지막으로 깊게 합친다. NOVA 설정으로 표현하지 못하는 ECharts 옵션의 통로다.
- `registerChartType(type, { label, base, modules, build, describe })`: 새 차트 종류를 등록한다. 내장 트레이딩 라인(`equity`)도 이 방식으로 등록되어 있다.

## 테스트

- 단위: `npm test` (`tests/chart.test.ts`)
- 브라우저: 개발 서버 실행 후 `npm run test:chart`. Playwright 브라우저가 없으면 `NOVA_BROWSER_CHANNEL=msedge`로 설치된 Edge를 쓸 수 있다.
