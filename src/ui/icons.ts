const shapes: Record<string, string> = {
  sword: '<path d="m16 3 4-2-1 5L9 16l-2-2L16 3Zm-12 9 7 7m-5-3-4 5 2 1 4-5"/>',
  save: '<path d="M5 3h12l4 4v14H3V3h2ZM7 3v6h9V3M7 21v-8h10v8"/>',
  play: '<path d="m8 4 11 8-11 8z"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  settings:
    '<path d="m10 2-1 3-3 1-3-1-2 4 3 2v3l-2 2 2 4 3-1 3 1 1 3h4l1-3 3-1 2 1 2-4-2-2v-4l2-2-2-3-3 1-3-2-1-2z" transform="translate(0 0) scale(.94)"/><circle cx="11.5" cy="11.5" r="3.5"/>',
  book: '<path d="M2 4c4-1 7 0 10 3 3-3 6-4 10-3v15c-4-1-7 0-10 3-3-3-6-4-10-3V4Zm10 3v15"/>',
  scroll:
    '<path d="M6 4h13a3 3 0 0 1 0 6h-2V6M6 4a3 3 0 0 1 3 3v10a4 4 0 0 1-8 0h13a4 4 0 0 0 4 4H5M12 10h3m-3 3h3"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  lock: '<rect x="6" y="10" width="12" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  location:
    '<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.5"/>',
  blood:
    '<path d="M12 2c-1 5-7 10-7 14a7 7 0 1 0 14 0c0-4-6-9-7-14Z"/><path d="M8 16q0 3 3 3"/>',
  diamond: '<path d="m12 2 8 10-8 10-8-10Z"/><path d="m12 6 4 6-4 6-4-6Z"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3V5Zm6-3v17m8-14v17"/>',
  pause: '<path d="M7 4v16M17 4v16" stroke-width="3"/>',
  wing: '<path d="M3 21c4-8 9-11 18-18-2 7-4 9-7 11l-3-1 1 3-5 1-4 4Z"/>',
  shrine: '<path d="m4 22 2-13 6-7 6 7 2 13H4Zm8-15v12m-4-8h8"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
};
export const icon = (name: string, size = 18) =>
  '<svg class="ico" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  (shapes[name] ?? shapes.diamond) +
  '</svg>';
