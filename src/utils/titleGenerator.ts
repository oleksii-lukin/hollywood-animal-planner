import type { TagInput } from '@/types/game'

interface TagLookup {
  [id: string]: { id: string; name: string; category: string }
}

function cleanTag(name: string): string {
  return name
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/\s*[—–-]\s*.*$/, '')
    .trim()
}

export async function generateMovieTitle(
  tags: TagInput[],
  tagLookup: TagLookup,
  usedTitles?: Set<string>
): Promise<string | null> {
  const tagLines = tags
    .map((t) => `${t.category}: ${cleanTag(tagLookup[t.id]?.name ?? t.id)}`)
    .join(', ')

  const forbidden = new Set<string>(usedTitles ?? [])
  const maxAttempts = 4

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const avoidList =
      forbidden.size > 0
        ? `\nForbidden titles (already used, NEVER output these): ${Array.from(forbidden).slice(-60).join(', ')}.`
        : ''

    const prompt = `Story elements: ${tagLines}.${avoidList}\nInvent ONE witty, punchy 1930s Golden Age Hollywood movie title (2 to 5 words) that captures the vibe without literally repeating all the tag names. Examples of the style: "The Hangman's Bride", "A Crown for Clumsy", "A Toast to Tomorrow", "Streets of Iron".\nOutput ONLY the title, nothing else.`

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 4000)

      const response = await fetch('http://localhost:1234/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: 'You are a witty 1930s Hollywood screenwriter naming movies. Reply with ONLY the movie title (2-5 words), no quotes or punctuation at the end.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: Math.min(1.3, 0.95 + attempt * 0.1),
          top_p: 0.9,
          max_tokens: 18
        })
      })

      clearTimeout(timeout)
      if (!response.ok) return null

      const data = await response.json()
      const rawTitle: string = data.choices?.[0]?.message?.content ?? ''
      const cleaned = rawTitle
        .split('\n')[0]
        .replace(/^["'«»*]+|["'«»*.]+$/g, '')
        .trim()

      if (!cleaned) continue

      const lower = cleaned.toLowerCase()
      if (!forbidden.has(lower)) {
        return cleaned
      }
    } catch {
      return null
    }
  }

  return null
}
