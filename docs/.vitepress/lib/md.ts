// Небольшой безопасный рендер Markdown для ответов ИИ: блоки кода, `код`, **жирный**, списки, заголовки.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function inline(s: string) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
}

export function renderMd(text: string): string {
  const out: string[] = []
  const parts = text.split(/```[\w-]*\n?([\s\S]*?)```/g)
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      out.push(`<pre><code>${esc(part.replace(/\n$/, ''))}</code></pre>`)
      return
    }
    let list: 'ul' | 'ol' | null = null
    const close = () => { if (list) { out.push(`</${list}>`); list = null } }
    for (const line of part.split('\n')) {
      const ul = line.match(/^\s*[-*]\s+(.*)/)
      const ol = line.match(/^\s*\d+[.)]\s+(.*)/)
      const h = line.match(/^#{1,4}\s+(.*)/)
      if (ul || ol) {
        const kind = ul ? 'ul' : 'ol'
        if (list !== kind) { close(); out.push(`<${kind}>`); list = kind }
        out.push(`<li>${inline((ul || ol)![1])}</li>`)
      } else {
        close()
        if (h) out.push(`<p><strong>${inline(h[1])}</strong></p>`)
        else if (line.trim()) out.push(`<p>${inline(line)}</p>`)
      }
    }
    close()
  })
  return out.join('')
}
