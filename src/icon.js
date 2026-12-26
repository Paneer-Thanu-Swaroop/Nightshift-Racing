const paths = {
  flag: '<path d="M3 22V3c6-5 11 5 18 0v12c-7 5-12-5-18 0"/><path stroke="none" fill="currentColor" d="M3 3q2-1.5 4.5-1v4q-2-.5-4.5 1zm9 1 4.5.9v4L12 8zm-4.5 2L12 8v4l-4.5-2zM3 11q2-1.5 4.5-1v4q-2-.5-4.5 1zm9 1 4.5.9v4L12 16zm4.5-3.1q2.5.4 4.5-1.9v4q-2 2.3-4.5 1.9z"/>',
  car: '<path d="M3 11l2.1-5.1A2 2 0 0 1 7 5h10a2 2 0 0 1 1.9.9L21 11l1 2v5H2v-5zM3 11h18M5 14h2m10 0h2M4 18v2m16-2v2M2 9l2 1m18-1-2 1"/>',
  garage: '<path d="M2 21V8l10-5 10 5v13M6 21V10h12v11M6 14h12M6 18h12"/>',
  pad: '<path d="M7 6h10c2 0 3.5 1.5 4.1 4.2l1.4 6.4c.6 3.5-1.9 4.7-4.1 2.4l-2.1-2.3H7.7L5.6 19c-2.2 2.3-4.7 1.1-4.1-2.4l1.4-6.4C3.5 7.5 5 6 7 6Z"/><path d="M5 11.5h5M7.5 9v5m7.2-1.5h.15M18 10h.15"/>',
  gear: '<path d="m10 2-.7 2.6-2.2 1.3L4.5 5 2 9l2 2v2l-2 2 2.5 4 2.6-.9 2.2 1.3L10 22h4l.7-2.6 2.2-1.3 2.6.9 2.5-4-2-2v-2l2-2-2.5-4-2.6.9-2.2-1.3L14 2Z"/><circle cx="12" cy="12" r="3.6"/>',
  coin: '<path d="M7 3h10l5 9-5 9H7l-5-9Z"/><path d="M15.5 8.5H10l-2 3.5 2 3.5h5.5" stroke-width="2.4"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  play: '<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
  time: '<path d="M10 2h4m-2 0v3m7 2 1-1M12 13l3-4"/><circle cx="12" cy="13.5" r="8.5"/>',
  siren: '<path d="M6 17v-5a6 6 0 1 1 12 0v5M4 17h16v4H4zm8-16v1M5 5 3 3m16 2 2-2M2 11h1m18 0h1"/>',
  drift: '<path d="M3 4c1 5 13 4 11 9s-9 3-8 9M10 2c1 4 14 6 10 13s-6 3-6 7"/>',
  wheel:
    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M2 10h20M12 14v8M3 13c4 0 7 4 7 8m4 0c0-4 3-8 7-8"/>',
  lock: '<path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zm7 5v2"/>',
  tick: '<path d="m5 12 5 5L20 6" stroke-width="3"/>',
  up: '<path d="m4 15 8-8 8 8"/>',
  down: '<path d="m4 9 8 8 8-8"/>',
  light: '<path d="M14 5C24 5 24 19 14 19H11V5Zm-7 1L2 8m5 2-5 2m5 2-5 2m5 2-5 2"/>',
  nos: '<path d="M10 3h4m-2 0v4m-4 3 2-3h4l2 3v11H8zm0 3h8"/>',
};
export const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + paths[k] + "</svg>";
