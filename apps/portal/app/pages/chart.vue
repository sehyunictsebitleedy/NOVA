<script setup lang="ts">
import type { NovaChartPalette, NovaChartType } from '@sebit-nova/chart/types'
import { chartPalettes, normalizeChartData, serializeOption, toEChartsOption, formatChartValue } from '@sebit-nova/chart/core'
import { applyChartToggles, chartCategories, chartPresets, chartToggles, type ChartToggleId } from '@sebit-nova/chart/presets'
import { readChartTheme } from '@sebit-nova/chart/theme'
import { chartDemoConfigs } from '../data/chart-demo'

useSeoMeta({ title: 'NOVA Chart | 데이터를 읽는 차트', description: 'NOVA Chart의 라인·영역·막대·원형·분포 차트를 옵션 토글과 코드로 확인하세요.' })
const { theme, toggleTheme } = useNovaTheme()
const route = useRoute(), router = useRouter()

const active = computed(() => chartPresets.find(preset => preset.type === route.query.type) ?? chartPresets[0]!)
const search = ref(''), sidebarOpen = ref(false), message = ref(''), copyStatus = ref(''), showTable = ref(false), busy = ref(false)
/** 데모 설정. 프리셋과 데모 데이터는 같은 type 목록으로 관리하며 테스트가 짝을 검증한다. */
const demo = computed(() => chartDemoConfigs[active.value.type]!)
const toggles = ref<Partial<Record<ChartToggleId, boolean>>>({})
const palette = ref<NovaChartPalette>('default')
const renderer = ref<'svg' | 'canvas'>('svg')
const chart = ref<{ toImage: (type?: 'png' | 'svg') => Promise<Blob> } | null>(null)

function resetState() {
  toggles.value = { ...active.value.toggles }
  palette.value = 'default'
  showTable.value = false
}
watch(() => active.value.type, resetState, { immediate: true })

const groups = computed(() => {
  const query = search.value.trim().toLowerCase()
  return chartCategories
    .map(category => ({ ...category, items: chartPresets.filter(preset => preset.category === category.id && `${preset.title} ${preset.type} ${category.label}`.toLowerCase().includes(query)) }))
    .filter(group => group.items.length)
})

const config = computed(() => ({ ...applyChartToggles(demo.value, toggles.value), palette: palette.value }))
const onCount = computed(() => Object.keys(active.value.toggles).filter(id => toggles.value[id as ChartToggleId]).length)
const tags = computed(() => [`${chartCategories.find(category => category.id === active.value.category)?.label ?? ''} 계열`, `옵션 토글 ${Object.keys(active.value.toggles).length}종`, `색상 ${active.value.palettes.length}종`, 'PNG·SVG 저장'])
const table = computed(() => {
  try { return normalizeChartData(config.value.data, config.value.names) } catch { return null }
})

const tabs = [{ label: '미리보기', value: 'preview' }, { label: '사용 코드', value: 'code' }, { label: 'API · 구현 범위', value: 'api' }]
const view = ref<string | number>('preview')
const usageCode = computed(() => `<script setup lang="ts">\nimport type { NovaChartConfig } from '@sebit-nova/chart/types'\nconst config: NovaChartConfig = ${JSON.stringify(config.value, null, 2).replace(/\n/g, '\n')}\n<\/script>\n\n<template>\n  <NovaChart :config="config" :height="420"${renderer.value === 'canvas' ? ' renderer="canvas"' : ''} label="${demo.value.title?.text ?? active.value.title}" />\n</template>\n\n// Layer: extends: ['@sebit-nova/chart']`)
const registryCode = `import { registerChartType } from '@sebit-nova/chart/core'\nimport { RadarChart } from 'echarts/charts'\n\n// 앱 시작 시 한 번 등록 (예: plugins/chart-types.ts)\nregisterChartType('radar-score', {\n  label: '레이더 점수',\n  modules: [RadarChart],\n  build: ({ option, data, theme }) => ({\n    ...option,\n    radar: { indicator: data.categories.map(name => ({ name, max: 100 })), axisName: { color: theme.muted } },\n    series: [{ type: 'radar', data: data.series.map(s => ({ name: s.name, value: s.values })) }],\n  }),\n})\n\n// 사용: <NovaChart :config="{ type: 'radar-score', data }" />`
const engineCode = ref('')
function updateEngineCode() {
  try { engineCode.value = serializeOption(toEChartsOption(config.value, readChartTheme())) } catch (error) { engineCode.value = error instanceof Error ? error.message : '변환하지 못했습니다.' }
}
onMounted(updateEngineCode)
watch([config, theme], () => nextTick(updateEngineCode))

async function choose(type: NovaChartType) {
  await router.replace({ query: { type } })
  view.value = 'preview'; sidebarOpen.value = false; message.value = ''; copyStatus.value = ''
}
function flip(id: ChartToggleId) {
  toggles.value = { ...toggles.value, [id]: !toggles.value[id] }
  message.value = `${chartToggles[id].label} ${toggles.value[id] ? '켜짐' : '꺼짐'}`
}
function onSelect(item: { name: string; seriesName: string; value: unknown }) {
  const value = Array.isArray(item.value) ? item.value.filter(part => typeof part === 'number').map(part => formatChartValue(part)).join(' · ') : formatChartValue(item.value)
  message.value = `선택: ${[item.name, item.seriesName].filter(Boolean).join(' · ')} — ${value}`
}
function reset() { resetState(); message.value = '옵션을 기본값으로 되돌렸습니다.' }
async function copy(text: string, label: string) {
  try { await navigator.clipboard.writeText(text); copyStatus.value = `${label}를 복사했습니다.` } catch { copyStatus.value = '복사 권한이 없어 자동 복사하지 못했습니다. 코드를 직접 선택해 주세요.' }
}
async function exportImage(type: 'png' | 'svg') {
  if (!chart.value || busy.value) return
  busy.value = true
  try {
    const blob = await chart.value.toImage(type)
    const url = URL.createObjectURL(blob), link = document.createElement('a')
    link.href = url; link.download = `nova-chart-${active.value.type}.${type}`
    document.body.appendChild(link); link.click(); link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    message.value = `${type.toUpperCase()} 이미지를 저장했습니다.`
  } catch (error) {
    message.value = error instanceof Error ? error.message : '이미지를 만들지 못했습니다.'
  } finally { busy.value = false }
}
const swatches = (id: NovaChartPalette) => chartPalettes[id][theme.value === 'light' ? 'light' : 'dark'].slice(0, 5)
const isRange = computed(() => ['area-range', 'bar-range'].includes(active.value.type))
</script>

<template>
  <div class="chart-portal" @keydown.esc="sidebarOpen = false">
    <a class="skip" href="#chart-main">본문으로 이동</a>
    <header class="cp-header">
      <NuxtLink to="/" class="brand" aria-label="NOVA 소개 사이트"><span>SEbit</span>NOVA<i aria-hidden="true">✳</i></NuxtLink>
      <nav aria-label="제품 탐색"><NuxtLink to="/ux">UX</NuxtLink><NuxtLink to="/chart" aria-current="page">Chart</NuxtLink><NuxtLink to="/grid">Grid</NuxtLink></nav>
      <button class="cp-theme" :aria-label="`${theme === 'dark' ? '라이트' : '다크'} 모드로 변경`" @click="toggleTheme">{{ theme === 'dark' ? '라이트' : '다크' }}</button>
      <button class="cp-mobile" :aria-expanded="sidebarOpen" aria-controls="chart-sidebar" @click="sidebarOpen = !sidebarOpen">차트 목록</button>
    </header>
    <div class="cp-layout">
      <aside id="chart-sidebar" class="cp-sidebar" :class="{ open: sidebarOpen }">
        <p class="cp-product">NOVA Chart</p>
        <label for="chart-search">차트 검색</label>
        <input id="chart-search" v-model="search" type="search" placeholder="예: 막대, 누적" />
        <nav aria-label="차트 종류">
          <section v-for="group in groups" :key="group.id">
            <h2>{{ group.label }}</h2>
            <button v-for="item in group.items" :key="item.type" :class="{ active: active.type === item.type }" :aria-current="active.type === item.type ? 'page' : undefined" @click="choose(item.type)">{{ item.title }}</button>
          </section>
          <p v-if="!groups.length">검색 결과가 없습니다.</p>
        </nav>
        <div class="cp-sidebar-note"><strong>Vue 3 / Nuxt</strong><p>ECharts 6 · SVG 렌더링</p><p>한 가지 설정 형식으로 차트 종류를 바꿉니다.</p></div>
      </aside>

      <main id="chart-main" class="cp-main">
        <div class="cp-title"><p>제품 / NOVA Chart / {{ active.title }}</p><h1>데이터를 읽는 차트</h1><p>한 가지 설정으로 그리고, 바꾸고, 내보내기.</p></div>
        <section class="cp-feature"><h2>{{ active.title }} 차트</h2><p>{{ active.description }}</p><ul><li v-for="tag in tags" :key="tag">{{ tag }}</li></ul></section>
        <NovaTabs v-model="view" :items="tabs">
          <template #default="{ item }">
            <div v-if="item.value === 'preview'" class="cp-preview">
              <div class="cp-workbench"><div><h3>{{ demo.title?.text }}</h3><p>생성 예시 데이터 · {{ renderer === 'svg' ? 'SVG' : 'Canvas' }} 렌더링</p></div><label>렌더러<select v-model="renderer" @change="message = `렌더러: ${renderer === 'svg' ? 'SVG' : 'Canvas'}`"><option value="svg">SVG · 선명한 확대</option><option value="canvas">Canvas · 대용량</option></select></label></div>
              <div class="cp-actions">
                <button :aria-pressed="showTable" @click="showTable = !showTable">데이터 표</button>
                <button @click="reset">기본값으로</button>
                <div class="cp-export">
                  <button :disabled="busy" @click="exportImage('png')">PNG 저장</button>
                  <button :disabled="busy || renderer === 'canvas'" :title="renderer === 'canvas' ? 'SVG 저장은 SVG 렌더러에서만 가능합니다.' : undefined" @click="exportImage('svg')">SVG 저장</button>
                </div>
              </div>
              <div class="cp-card" :aria-busy="busy">
                <NovaChart ref="chart" :config="config" :renderer="renderer" :height="440" :label="`${active.title} 차트 · ${demo.title?.text ?? ''}`" @select="onSelect" />
                <div v-if="showTable && table" class="cp-table">
                  <table>
                    <caption>{{ demo.title?.text }} 데이터</caption>
                    <thead><tr><th scope="col">항목</th><th v-for="series in table.series" :key="series.key" scope="col">{{ series.name }}</th><th v-if="table.series[0]?.sizes" scope="col">크기</th></tr></thead>
                    <tbody><tr v-for="(category, row) in table.categories" :key="`${category}-${row}`"><th scope="row">{{ category }}<template v-if="active.category === 'distribution'"> ({{ formatChartValue(table.xValues?.[row]) }})</template></th><td v-for="series in table.series" :key="series.key">{{ formatChartValue(series.values[row]) }}</td><td v-if="table.series[0]?.sizes">{{ formatChartValue(table.series[0]?.sizes?.[row]) }}</td></tr></tbody>
                  </table>
                  <p v-if="isRange">범위형은 첫 열이 하한, 둘째 열이 상한입니다.</p>
                </div>
              </div>

              <section class="cp-options" aria-labelledby="chart-options-title">
                <div class="cp-options-head"><h2 id="chart-options-title">차트 옵션</h2></div>
                <ul class="cp-toggles">
                  <li v-for="(_, id) in active.toggles" :key="id">
                    <button :aria-pressed="!!toggles[id]" :title="chartToggles[id].description" @click="flip(id)">
                      <UIcon :name="chartToggles[id].icon" aria-hidden="true" /><span>{{ chartToggles[id].label }}</span>
                    </button>
                  </li>
                </ul>
                <div v-if="active.palettes.length" class="cp-segments">
                  <div role="radiogroup" aria-labelledby="chart-palette-title">
                    <h3 id="chart-palette-title">색상</h3>
                    <div class="cp-segment">
                      <button v-for="id in active.palettes" :key="id" role="radio" :aria-checked="palette === id" @click="palette = id; message = `색상: ${chartPalettes[id].label}`">
                        <span class="cp-swatches" aria-hidden="true"><i v-for="color in swatches(id)" :key="color" :style="{ background: color }" /></span>{{ chartPalettes[id].label }}
                      </button>
                    </div>
                    <p v-if="chartPalettes[palette].note" class="cp-note">{{ chartPalettes[palette].note }}</p>
                  </div>
                </div>
              </section>
              <p class="cp-message" role="status">{{ message || '옵션을 눌러 설정이 바뀌는 모습을 확인하세요. 사용 코드 탭에 현재 설정이 그대로 나옵니다.' }}</p>
              <div class="cp-contract"><span>계열 <strong>{{ table?.series.length ?? 0 }}</strong></span><span>항목 <strong>{{ table?.categories.length ?? 0 }}</strong></span><span>켜진 옵션 <strong>{{ onCount }}</strong></span><p>설정은 JSON이라 저장·전달할 수 있습니다. 새로고침하면 옵션이 기본값으로 돌아갑니다.</p></div>
              <p class="cp-limit">모든 수치는 데모용 생성 데이터입니다. 범위 선택기 영역에서는 Ctrl + 휠로 확대할 수 있습니다.</p>
            </div>

            <div v-else-if="item.value === 'code'" class="cp-doc">
              <div class="cp-code-head"><h3>NOVA 설정</h3><NovaButton label="코드 복사" variant="outline" @click="copy(usageCode, '사용 코드')" /></div>
              <p>현재 화면의 옵션 상태가 반영된 설정입니다. 함수 없이 JSON만으로 표현되어 저장·전달할 수 있습니다.</p>
              <pre><code>{{ usageCode }}</code></pre>
              <div class="cp-code-head"><h3>변환된 ECharts 6 option</h3><NovaButton label="option 복사" variant="outline" @click="copy(engineCode, 'ECharts option')" /></div>
              <p>toEChartsOption(config, theme)의 결과입니다. 테마 토큰이 색으로 풀려 있고, 함수 값은 [함수]로 표시합니다.</p>
              <pre class="cp-engine"><code>{{ engineCode }}</code></pre>
              <p class="cp-copy-status" role="status">{{ copyStatus }}</p>
            </div>

            <div v-else class="cp-doc">
              <h3>NovaChart 공개 API</h3>
              <div class="cp-api-scroll"><table>
                <thead><tr><th>이름</th><th>계약</th></tr></thead>
                <tbody>
                  <tr><td>config</td><td>NovaChartConfig · type, data, names, title, axis, grid, legend, tooltip, range, label, mark, pie, gauge, a11y, referenceLines, extend, animation(전환 켜기·끄기), palette</td></tr>
                  <tr><td>config.referenceLines</td><td>{ value, label, tone(neutral·primary·success·warning·danger), axis(value·category) }[] · 목표·임계·원금 기준선(점선 + 라벨). 첫 번째 보이는 계열에 붙음</td></tr>
                  <tr><td>config.extend</td><td>{ option, series } · 변환 결과에 마지막으로 깊게 합치는 ECharts 원본 옵션. series가 객체면 모든 계열, 배열이면 순서대로</td></tr>
                  <tr><td>config.data</td><td>json(rows + keys) · rows(첫 행 헤더) · columns(열 첫 값이 이름). 숫자가 아닌 값은 결측으로 처리</td></tr>
                  <tr><td>height / label / renderer</td><td>높이(px 또는 CSS 값) / 접근성 이름 / 'svg'(기본) · 'canvas'</td></tr>
                  <tr><td>@select / @error</td><td>클릭한 항목 { name, seriesName, value } / 설정 오류 메시지</td></tr>
                  <tr><td>ref 메서드</td><td>toImage('png' | 'svg'), getOption()</td></tr>
                  <tr><td>동작</td><td>Grid·UX와 같이 장식용 등장 효과 없이 값이 바뀔 때만 --nova-motion-duration(200ms) 동안 전환. 동작 줄이기 설정에서는 전환 없음</td></tr>
                  <tr><td>toEChartsOption(config, theme)</td><td>순수 함수. 같은 입력이면 같은 option. 단위 테스트 대상</td></tr>
                  <tr><td>applyChartToggles(config, state)</td><td>데모 토글 상태를 설정에 적용한 새 객체를 반환</td></tr>
                  <tr><td>registerChartType(type, definition)</td><td>차트 종류 등록 · { label, base(내장 종류), modules(ECharts 모듈), build(context), describe } · 해제 함수 반환. 트레이딩 라인(equity)이 이 방식으로 등록됨</td></tr>
                  <tr><td>getChartType / listChartTypes</td><td>등록 정의 조회 / 내장 + 등록 종류 이름 목록</td></tr>
                </tbody>
              </table></div>
              <h3>차트 종류 등록 예시</h3>
              <pre><code>{{ registryCode }}</code></pre>
              <h3>1차 구현 범위와 다음 단계</h3>
              <p>현재: 라인·스플라인·스텝, 영역·범위 영역·누적 영역·누적 100%, 막대·범위 막대·누적 막대·누적 100%, 도넛·파이·게이지, 산점도·버블 16종 + NOVA 차별화 트레이딩 라인(T16). 테마 토큰 동기화, 크기 추종, 범위 선택기, 기준선, extend, 등록형 확장, 무늬 접근성, 데이터 표, PNG·SVG 저장.</p>
              <p>차별화 T15 AI 워크플로우 그래프·T17 온톨로지 그래프는 실자산 엔진이 Vue Flow(Nexus·Sentinel)라 이 저장소로 자산을 옮긴 뒤 같은 카테고리에 추가합니다.</p>
              <p>후속: 결합·윙·브로큰·박스플롯·캔들스틱·히스토그램·레이더·히트맵·트리맵·선버스트·센키·트리(2차), 지도·간트·워드클라우드·실시간(3차). 실서비스 데이터 연결과 Grid 연동은 아직입니다.</p>
            </div>
          </template>
        </NovaTabs>
      </main>
    </div>
  </div>
</template>

<style src="../assets/css/chart-portal.css"></style>
