<script setup lang="ts">
import { init, use, registerLocale, type ECharts } from 'echarts/core'
import { BarChart, GaugeChart, LineChart, PieChart, ScatterChart } from 'echarts/charts'
import { AriaComponent, DataZoomComponent, GraphicComponent, GridComponent, LegendComponent, MarkLineComponent, TitleComponent, TooltipComponent } from 'echarts/components'
import { LabelLayout, UniversalTransition } from 'echarts/features'
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers'
// @ts-expect-error -- ECharts는 lib/i18n 로캘 객체의 타입 선언을 제공하지 않는다.
import langKO from 'echarts/lib/i18n/langKO.js'
import type { NovaChartConfig } from '../../shared/types'
import { readChartTheme } from '../../shared/theme'
import { getChartType, toEChartsOption } from '../../shared/core'

use([BarChart, GaugeChart, LineChart, PieChart, ScatterChart, AriaComponent, DataZoomComponent, GraphicComponent, GridComponent, LegendComponent, MarkLineComponent, TitleComponent, TooltipComponent, LabelLayout, UniversalTransition, CanvasRenderer, SVGRenderer])
registerLocale('KO', langKO)

const props = withDefaults(defineProps<{ config: NovaChartConfig; height?: number | string; label?: string; renderer?: 'svg' | 'canvas' }>(), { height: 420, label: '차트', renderer: 'svg' })
const emit = defineEmits<{ select: [item: { name: string; seriesName: string; value: unknown }]; error: [message: string] }>()
const root = ref<HTMLElement | null>(null)
const error = ref('')
/** 서버 렌더링·첫 마운트 전 대체 화면. 페이지가 ClientOnly로 감쌀 필요가 없다. */
const ready = ref(false)
let chart: ECharts | null = null
let resizeObserver: ResizeObserver | null = null
let themeObserver: MutationObserver | null = null

const readTheme = () => readChartTheme()

function render() {
  if (!chart) return
  try {
    const modules = getChartType(props.config.type)?.modules
    if (modules?.length) use(modules as Parameters<typeof use>[0])
    const option = toEChartsOption(props.config, readTheme())
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) option.animation = false
    error.value = ''
    chart.setOption(option, { notMerge: true })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '차트를 그리지 못했습니다.'
    chart.clear()
    emit('error', error.value)
  }
}

/** 인스턴스를 만들고 이벤트를 연결한다. 렌더러를 바꿀 때도 같은 경로를 써서 @select가 끊기지 않게 한다. */
function createChart() {
  chart?.dispose()
  chart = init(root.value!, undefined, { renderer: props.renderer, locale: 'KO' })
  chart.on('click', (params: { name?: string; seriesName?: string; value?: unknown }) => emit('select', { name: params.name ?? '', seriesName: params.seriesName ?? '', value: params.value }))
  render()
}

onMounted(() => {
  createChart()
  ready.value = true
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(root.value!)
  themeObserver = new MutationObserver(() => render())
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

watch(() => props.config, () => render(), { deep: true })
watch(() => props.renderer, () => { if (chart) createChart() })

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  chart?.dispose()
  chart = null
})

async function toImage(type: 'png' | 'svg' = 'png'): Promise<Blob> {
  if (!chart) throw new Error('차트가 아직 준비되지 않았습니다.')
  const background = readTheme().background
  const url = chart.getDataURL({ type: props.renderer === 'svg' ? 'svg' : 'png', pixelRatio: 2, backgroundColor: background })
  if (props.renderer === 'svg' && type === 'svg') return await (await fetch(url)).blob()
  if (props.renderer !== 'svg') return await (await fetch(url)).blob()
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = chart.getWidth() * 2
  canvas.height = chart.getHeight() * 2
  const context = canvas.getContext('2d')!
  context.fillStyle = background
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('이미지를 만들지 못했습니다.')), 'image/png'))
}

defineExpose({
  /** 현재 화면을 이미지로 만든다. 배경은 NOVA 테마 배경으로 채운다. */
  toImage,
  getOption: () => chart?.getOption(),
})
</script>

<template>
  <figure class="nova-chart" :aria-label="label" :style="{ height: typeof height === 'number' ? `${height}px` : height }">
    <div ref="root" class="nova-chart-canvas" role="img" />
    <p v-if="!ready" class="nova-chart-loading" aria-live="polite">차트를 준비하고 있습니다…</p>
    <p v-if="error" class="nova-chart-error" role="alert">{{ error }}</p>
  </figure>
</template>

<style>
.nova-chart{position:relative;width:100%;min-width:0;margin:0}
.nova-chart-canvas{width:100%;height:100%}
.nova-chart-loading{position:absolute;inset:0;display:grid;place-items:center;margin:0;font-size:.875rem;color:var(--nova-text-muted)}
.nova-chart-error{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font-size:.875rem;color:var(--nova-text-muted)}
</style>
