import type { NovaChartTheme } from './types'

function parseMotion(value: string): number {
  const number = Number.parseFloat(value)
  if (!Number.isFinite(number)) return 200
  return value.trim().endsWith('ms') ? number : number * 1000
}

/** 문서의 --nova-* 토큰에서 차트 테마를 읽는다. 브라우저에서만 호출한다. */
export function readChartTheme(element: Element = document.documentElement): NovaChartTheme {
  const style = getComputedStyle(element)
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
  const mode = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  return {
    mode,
    text: token('--nova-text', mode === 'light' ? '#27252e' : '#eeedf0'),
    muted: token('--nova-text-muted', mode === 'light' ? '#696572' : '#aaa7b2'),
    border: token('--nova-border', mode === 'light' ? '#dad7e0' : '#36353d'),
    surface: token('--nova-surface', mode === 'light' ? '#efedf3' : '#1d1d22'),
    background: token('--nova-bg', mode === 'light' ? '#f8f8fa' : '#151518'),
    primary: token('--nova-primary', mode === 'light' ? '#67479a' : '#b7a2eb'),
    // ECharts SVG serialization embeds CSS in double-quoted XML attributes.
    // Preserve quoted font names with single quotes so exported SVG stays valid.
    font: token('--nova-font-family', 'sans-serif').replaceAll('"', "'"),
    motion: parseMotion(token('--nova-motion-duration', '200ms')),
  }
}
