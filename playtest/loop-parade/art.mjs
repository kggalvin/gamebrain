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
  ring:'M14 12A6 6 0 1 1 2 12a6 6 0 0 1 12 0Zm8 0A6 6 0 1 1 10 12a6 6 0 0 1 12 0Z',
  flanger:'M2 17Q7 2 12 12T22 7M2 11Q7 -1 12 6T22 4',
  fold:'M2 15l4-9 6 13 6-13 4 9',
  expand:'m6 9 6 6 6-6'
}
export const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'
