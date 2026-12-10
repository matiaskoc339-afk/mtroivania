import { rooms } from '../data/world';
import type { State } from '../core/state';
export function renderMap(s: State, overview = false) {
  const known = new Set(s.seen),
    visible = s.seen.map((id) => rooms[id]);
  const xs = visible.map((r) => r.map[0]),
    ys = visible.map((r) => r.map[1]);
  const minX = Math.min(...xs) - 1,
    maxX = Math.max(...xs) + 1,
    minY = Math.min(...ys) - 1,
    maxY = Math.max(...ys) + 1;
  const w = Math.max(365, (maxX - minX + 1) * 49),
    h = Math.max(120, (maxY - minY + 1) * 36);
  const coord = (id: number) => [
    (rooms[id].map[0] - minX) * 49 + 16,
    (rooms[id].map[1] - minY) * 36 + 12,
  ];
  const links: string[] = [],
    nodes: string[] = [];
  for (const r of visible) {
    const [x, y] = coord(r.id);
    for (const d of r.doors) {
      if (d.key?.startsWith('wall') && !s.doors.includes(d.key)) continue;
      const [tx, ty] = coord(d.to);
      if (known.has(d.to)) {
        if (d.to > r.id)
          links.push(
            '<path d="M' +
              x +
              ' ' +
              y +
              ' L' +
              tx +
              ' ' +
              ty +
              '" stroke="#8d8066" stroke-width="2" fill="none"/>'
          );
      } else {
        const angle = Math.atan2(ty - y, tx - x);
        const ex = x + Math.cos(angle) * 23,
          ey = y + Math.sin(angle) * 22;
        links.push(
          '<path d="M' +
            x +
            ' ' +
            y +
            ' L' +
            ex +
            ' ' +
            ey +
            '" stroke="#b5a581" stroke-dasharray="2 2"/><circle cx="' +
            ex +
            '" cy="' +
            ey +
            '" r="2" fill="#988b73"/>'
        );
      }
    }
    const active = r.id === s.room,
      shrine = r.features.some((f) => f.k === 'shrine');
    nodes.push(
      '<g role="button" tabindex="0" data-act="marker:' +
        r.id +
        '" aria-label="Marcar ' +
        r.name +
        '"><title>' +
        r.name +
        '</title><rect x="' +
        (x - 13) +
        '" y="' +
        (y - 6) +
        '" width="26" height="12" rx="1" fill="' +
        (active ? '#d1b37e' : '#354447') +
        '" stroke="' +
        (shrine ? '#e4cd9e' : '#7e8277') +
        '"/>' +
        (active
          ? '<circle cx="' + x + '" cy="' + y + '" r="2.7" fill="#263033"/>'
          : '') +
        (shrine
          ? '<path d="m' +
            (x - 4) +
            ' ' +
            (y - 9) +
            ' 4 -5 4 5z" fill="#e3c694"/>'
          : '') +
        (s.markers.includes(r.id)
          ? '<circle cx="' +
            (x + 12) +
            '" cy="' +
            (y - 8) +
            '" r="3.5" fill="#cb8870"/>'
          : '') +
        '</g>'
    );
  }
  const [cx, cy] = coord(s.room);
  const vw = overview ? w : Math.min(w, 490),
    vh = overview ? h : Math.min(h, 168);
  const sx = overview ? 0 : Math.min(Math.max(0, cx - vw / 2), w - vw),
    sy = overview ? 0 : Math.min(Math.max(0, cy - vh / 2), h - vh);
  const box = [sx, sy, vw, vh].join(' ');
  return (
    '<div class="mapwrap"><svg role="img" aria-label="Plano de las habitaciones descubiertas" viewBox="' +
    box +
    '">' +
    links.join('') +
    nodes.join('') +
    '</svg></div><div class="legend"><span><b>◆</b> Posición</span><span><b>△</b> Santuario</span><span><b>···</b> Paso pendiente</span><span><b>●</b> Marcador</span></div><div class="actions"><button class="btn" data-act="mapZoom">' +
    (overview ? 'Centrar en mi posición' : 'Ver todo el mapa descubierto') +
    '</button></div><p style="margin-top:14px">Selecciona una habitación descubierta para poner o quitar un marcador.</p>'
  );
}
