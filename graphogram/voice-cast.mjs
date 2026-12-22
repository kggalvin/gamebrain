function voiceIds(voices) {
  return [...new Set(voices.map(voice => voice.id))]
}

export function defaultCast(voices, count) {
  const ids = voiceIds(voices)
  if (!ids.length) return []
  return Array.from({ length: count }, (_, i) => ids[i % ids.length])
}

export function assignVoice(cast, portrait, id, voices) {
  const next = cast.slice()
  if (!Number.isInteger(portrait) || portrait < 0 || portrait >= cast.length) return next
  const ids = voiceIds(voices)
  if (!ids.includes(id)) return next

  // When voices have to be shared, leave the other portraits alone.
  const owner = cast.indexOf(id)
  if (ids.length >= cast.length && owner >= 0) next[owner] = cast[portrait]
  next[portrait] = id
  return next
}

export function shuffleCast(cast, voices, random = Math.random) {
  const ids = voiceIds(voices)
  if (!ids.length || !cast.length) return []
  const next = []
  while (next.length < cast.length) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    next.push(...ids)
  }
  // Keep a second option available even for a single portrait.
  if (ids.length > 1 && cast.every((id, i) => id === next[i])) {
    [next[0], next[1]] = [next[1], next[0]]
  }
  return next.slice(0, cast.length)
}
