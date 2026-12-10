import { regions, rooms, type Door, type Room } from '../data/world';
import { gateOpen, type State } from '../core/state';
import { clamp } from '../core/physics';

function bounds(r: Room) {
  const w = r.width * 0.074,
    h = r.height * 0.074;
  return { x: r.map[0] * 132 - w / 2, y: r.map[1] * 84 - h / 2, w, h };
}
function point(r: Room, x: number, y: number) {
  const b = bounds(r);
  return { x: b.x + (x / r.width) * b.w, y: b.y + (y / r.height) * b.h };
}
function aperture(r: Room, d: Door) {
  const b = bounds(r),
    target = rooms[d.to];
  const p = point(r, d.x, d.y);
  if (d.edge) return { ...p, x: d.edge === 'left' ? b.x : b.x + b.w };
  if (target.map[1] !== r.map[1])
    return { ...p, y: target.map[1] < r.map[1] ? b.y : b.y + b.h };
  return { ...p, x: target.map[0] < r.map[0] ? b.x : b.x + b.w };
}
export function renderMap(s: State, overview = false) {
  const visible = s.seen.map((id) => rooms[id]);
  const links: string[] = [],
    nodes: string[] = [];
  const regionLabels = new Map<number, Room>();
  for (const r of visible) {
    const first = regionLabels.get(r.region);
    if (
      !first ||
      r.map[1] < first.map[1] ||
      (r.map[1] === first.map[1] && r.map[0] < first.map[0])
    )
      regionLabels.set(r.region, r);
  }
  for (const r of visible) {
    const b = bounds(r);
    const floors = r.platforms
      .map((p) => {
        const at = point(r, p.x, p.y);
        return `<path d="M${at.x} ${at.y}h${p.w * 0.074}" stroke="#71847e" stroke-width="1"/>`;
      })
      .join('');
    let symbols = '';
    for (const d of r.doors) {
      if (d.key?.startsWith('wall') && !s.doors.includes(d.key)) continue;
      const target = rooms[d.to],
        known = s.seen.includes(d.to);
      const a = aperture(r, d),
        z = aperture(target, target.doors.find((v) => v.to === r.id)!);
      const locked =
        (!!d.key && !s.doors.includes(d.key)) || !gateOpen(s, d.gate);
      const color = locked ? '#dd967e' : d.key ? '#9ed8ba' : '#b7a98d';
      symbols += `<circle cx="${a.x}" cy="${a.y}" r="2.1" fill="${color}"/>`;
      if (known && r.id > target.id) continue;
      const vertical = r.map[1] !== target.map[1] && !d.edge;
      const path = known
        ? vertical
          ? `V${(a.y + z.y) / 2}H${z.x}V${z.y}`
          : `H${(a.x + z.x) / 2}V${z.y}H${z.x}`
        : vertical
          ? `v${Math.sign(z.y - a.y) * 11}`
          : `h${Math.sign(z.x - a.x) * 11}`;
      links.push(
        `<path d="M${a.x} ${a.y}${path}" stroke="${color}" ${known ? '' : 'stroke-dasharray="2 2"'} fill="none"/>`
      );
    }
    const shrine = r.features.find((f) => f.k === 'shrine');
    if (shrine) {
      const p = point(r, shrine.x, shrine.y);
      symbols += `<path d="M${p.x} ${p.y - 7}l4 6h-8z" fill="#eed49c"/>`;
    }
    const title = `<text x="${b.x + b.w / 2}" y="${b.y + b.h + 10}" text-anchor="middle" fill="#ded8c6" font-size="7.4">${r.name}</text>`;
    const region =
      regionLabels.get(r.region) === r
        ? `<text x="${b.x}" y="${b.y - 11}" fill="#d8b87f" font-size="8" letter-spacing=".55">${regions[r.region].toLocaleUpperCase('es')}</text>`
        : '';
    nodes.push(
      `${region}<g role="button" tabindex="0" data-act="marker:${r.id}" aria-label="Marcar ${r.name}" aria-pressed="${s.markers.includes(r.id)}"><title>${regions[r.region]} · ${r.name}</title><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${r.id === s.room ? '#45463e' : '#273438'}" stroke="#918e7f"/>${floors}${symbols}${title}<circle class="pin" cx="${b.x + b.w - 5}" cy="${b.y + 5}" r="2.8" fill="#eb9e7b"/></g>`
    );
  }
  const pos = point(rooms[s.room], s.x, s.y - 15);
  const boxes = visible.map(bounds);
  const x = Math.min(...boxes.map((b) => b.x)) - 24,
    y = Math.min(...boxes.map((b) => b.y)) - 24;
  const nameEnds = [...regionLabels.values()].map(
    (r) => bounds(r).x + regions[r.region].length * 6
  );
  const w = Math.max(...boxes.map((b) => b.x + b.w), ...nameEnds) + 24 - x;
  const h = Math.max(...boxes.map((b) => b.y + b.h)) + 24 - y;
  const view = overview ? [x, y, w, h] : [pos.x - 158, pos.y - 85, 316, 170];
  return `<div class="mapwrap"><svg role="group" aria-label="Plano de las habitaciones descubiertas" viewBox="${view.join(' ')}">${links.join('')}${nodes.join('')}<circle cx="${pos.x}" cy="${pos.y}" r="2.6" fill="#fff1a8" stroke="#292d26" pointer-events="none"/></svg></div>
    <div class="legend"><span style="color:#ffe3a2">● Posición</span><span>△ Santuario</span><span>··· Paso pendiente</span><span style="color:#eb9e7b">● Marcador</span><span style="color:#dd967e">● Cerrado</span><span style="color:#9ed8ba">● Atajo abierto</span></div><div class="actions"><button class="btn" data-act="mapZoom">${overview ? 'Centrar en mi posición' : 'Ver todo el mapa descubierto'}</button></div><p>Rueda para acercar. Arrastra para mover el plano. Selecciona una sala para marcarla.</p>`;
}

export function bindMap(svg: SVGSVGElement) {
  const box = svg.viewBox.baseVal;
  const local = (e: PointerEvent | WheelEvent) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse()
    );
  svg.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const p = local(e),
        scale =
          clamp(
            box.width * Math.exp(clamp(e.deltaY, -180, 180) * 0.002),
            70,
            5000
          ) / box.width;
      box.x = p.x + (box.x - p.x) * scale;
      box.y = p.y + (box.y - p.y) * scale;
      box.width *= scale;
      box.height *= scale;
    },
    { passive: false }
  );
  let origin: { x: number; y: number } | null = null,
    dragged = false;
  svg.onpointerdown = (e) => {
    origin = { x: e.clientX, y: e.clientY };
    dragged = false;
  };
  svg.onpointermove = (e) => {
    if (!origin || !e.buttons) return;
    if (!dragged && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 4)
      return;
    dragged = true;
    svg.setPointerCapture(e.pointerId);
    const scale = 1 / svg.getScreenCTM()!.a;
    box.x -= (e.clientX - origin.x) * scale;
    box.y -= (e.clientY - origin.y) * scale;
    origin = { x: e.clientX, y: e.clientY };
  };
  svg.onpointerup = svg.onpointercancel = () => {
    origin = null;
  };
  svg.addEventListener(
    'click',
    (e) => {
      if (dragged) {
        e.stopPropagation();
        dragged = false;
      }
    },
    true
  );
}
export function miniMap(r: Room, s: State, x: number, y: number) {
  const terrain = r.platforms
    .filter((p) => !p.lift)
    .map(
      (p) =>
        `<path d="M${p.x} ${p.y}h${p.w}" stroke="#afbaac" stroke-width="8"/>`
    )
    .join('');
  const doors = r.doors
    .filter((d) => !d.key?.startsWith('wall') || s.doors.includes(d.key))
    .map(
      (d) =>
        `<circle cx="${d.x}" cy="${d.y - 12}" r="12" fill="${(d.key && !s.doors.includes(d.key)) || !gateOpen(s, d.gate) ? '#ce8a74' : '#a3bfba'}"/>`
    )
    .join('');
  const shrine = r.features.find((f) => f.k === 'shrine');
  const altar = shrine
    ? `<path d="M${shrine.x} ${shrine.y - 30}l15 22h-30z" fill="#d4b988"/>`
    : '';
  return `<svg class="minimap" viewBox="0 0 ${r.width} ${r.height}" aria-label="Relieve de la sala actual">${terrain}${doors}${altar}<circle id="mini-position" cx="${x}" cy="${y}" r="14" fill="#ffe0a4"/></svg>`;
}
