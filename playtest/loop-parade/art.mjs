const icons={
  back:'M21 12H3m7-7-7 7 7 7',add:'M4 12h16M12 4v16',close:'m5 5 14 14M19 5 5 19',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2.3Q12 12 12 14m0 3v.1',
  star:'m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
  link:'m10 13 4-4m-4-2 2-2a5 5 0 0 1 7 7l-3 3M8 9l-3 3a5 5 0 0 0 7 7l2-2',
  mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6',
  camera:'M3 6h12v12H3zM15 10l6-4v12l-6-4Z',
  phones:'M3 17v-5a9 9 0 1 1 18 0v5M3 13h4v7H5q-2 0-2-3zm18 0h-4v7h2q2 0 2-3z',
  volume:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
  replay:'M4 12a8 8 0 1 0 3-6l-3 3V3m0 6h6',
  undo:'M3 10h12a5 5 0 0 1 0 10h-4m-3-5-5-5 5-5',
  pause:'M7 5h3v14H7zM14 5h3v14h-3Z',play:'M6 4v16l14-8Z',stop:'M5 5h14v14H5Z',
  bin:'M4 6h16m-14 0 1 15h10l1-15m-9 0V3h6v3m-5 4v7m4-7v7',
  parade:'M3 10v4M8 6v12M13 3v18M18 7v10m4-7v4',
  pitch:'M3 17h10V7m-4 4 4-4 4 4M21 4h-9', reverb:'M4 10v4m4-9v14m4-12v10m4-8v6m4-4v2',
  echo:'M4 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0Zm9-5q5 5 0 10m4-13q8 8 0 16',
  eq:'M5 4v5m0 4v7M3 9h4v4H3Zm9-5v10m0 4v2m-2-6h4v4h-4Zm9-14v2m0 4v10M17 6h4v4h-4Z',
  compressor:'M3 12h18M12 2v7m-3-3 3 3 3-3m-3 16v-7m-3 3 3-3 3 3',
  expand:'m6 9 6 6 6-6'
}
export const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'

// A little paper band. These illustrations double as pose cues for the memory round.
const drawings=[
  '<path d="M22 31q6-12 14 0m13 0q6-12 14 0M9 24l-5-6m71 6 5-7"/><path fill="currentColor" d="M18 39q24 5 48-2Q65 67 43 67T18 39Z"/><path fill="#fff9e9" stroke="none" d="M21 42q23 4 42-2l-2 7q-18 5-38 1Z"/><path fill="var(--pad)" stroke="none" d="M30 60q12-10 25 0-10 10-25 0"/>',
  '<path d="M57 17q-9 13-21 17H14v10h21q15 4 22 17ZM14 37H7v-3m0 3v6m11 2v6a8 8 0 0 0 16 0v-6M21 32v-7m8 7v-7m-11 0h6m2 0h6"/><ellipse cx="58" cy="39" rx="6" ry="23" fill="currentColor"/><path d="m69 28 5-5m-4 16h9m-10 10 5 5"/>',
  '<path d="M13 29h14l6 8h8v-8h32v11l-22 6a19 19 0 1 1-37-8Z"/><circle cx="32" cy="47" r="9" fill="currentColor"/><path d="M36 21v-9m-8 12-5-7m21 7 6-7m-37 22-5 1a6 6 0 1 0 4 11"/>',
  '<path d="m16 22 14 5-14 5m51-10-14 5 14 5M7 36q-7 10 0 10t0-10Zm69 0q-7 10 0 10t0-10Z"/><ellipse cx="42" cy="49" rx="16" ry="19" fill="currentColor"/><path fill="var(--pad)" stroke="none" d="M31 57q11-9 22 0-10 16-22 0"/>',
  '<circle cx="42" cy="40" r="25"/><circle cx="42" cy="40" r="18"/><circle cx="42" cy="40" r="6" fill="currentColor"/><path d="m22 56-6 9m46-9 6 9M4 39h5m65 0h6M9 24l5 2m56 0 5-2M42 43l14 20m-4 2h10"/>',
  '<path d="m31 37-7-11q-4-6-7-2t1 10l-3-3q-6-5-7 1t13 23q7 10 18 5l7-5m-26-21L8 21q-5-9 3-8l10 10m1 0-4-8q-2-6 4-5l11 13" transform="translate(8 4) rotate(-6 28 40)"/><path fill="var(--pad)" d="m41 59-7-17q-2-9 5-7l6 8-4-25q0-7 6-5l5 21 1-21q4-7 7 0l-1 23 5-18q6-5 7 2l-7 22 6-7q7-4 5 4L63 60q-9 11-22-1Z"/><path d="m31 12-3-6m8 6 1-7"/>',
  '<path d="M4 40q12-46 25 0t26 0 25 0" stroke-width="6"/><path d="M4 54q12-46 25 0t26 0 25 0" opacity=".45"/>',
  '<path fill="currentColor" d="M36 7q2 29 27 33-26 4-27 31-4-27-28-31Q32 36 36 7Z"/><path d="M65 6q0 12 12 14-12 2-12 13-2-11-13-13Q63 18 65 6ZM15 11v11m-5-5h10m45 35v12m-6-6h12"/>'
]
export const art=i=>'<svg class="art" viewBox="0 0 84 78" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+drawings[i]+'</svg>'
