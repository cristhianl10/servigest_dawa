/**
 * Enrutador ortogonal simple para los diagramas de entidad-relacion y clases.
 * Calcula una ruta que evita los rectangulos de los nodos y devuelve los
 * puntos intermedios que draw.io debe dibujar (edgeStyle=none).
 */

const GAP = 14;
const MARGEN_PAGINA = 18;
const COSTO_GIRO = 40;
const COSTO_REUSO = 10;

const OPUESTO = { n: 's', s: 'n', e: 'w', w: 'e' };

function absoluto(nodo, porId) {
  const padre = nodo.parent ? porId.get(nodo.parent) : null;
  return {
    ...nodo,
    ax: (padre?.x ?? 0) + (nodo.x ?? 0),
    ay: (padre?.y ?? 0) + (nodo.y ?? 0),
    aw: nodo.w ?? 160,
    ah: nodo.h ?? 60,
  };
}

function centro(r) {
  return { x: r.ax + r.aw / 2, y: r.ay + r.ah / 2 };
}

function puerto(r, lado) {
  if (lado === 'n') return { x: r.ax + r.aw / 2, y: r.ay };
  if (lado === 's') return { x: r.ax + r.aw / 2, y: r.ay + r.ah };
  if (lado === 'e') return { x: r.ax + r.aw, y: r.ay + r.ah / 2 };
  return { x: r.ax, y: r.ay + r.ah / 2 };
}

function desplazar(p, lado) {
  if (lado === 'n') return { x: p.x, y: p.y - GAP };
  if (lado === 's') return { x: p.x, y: p.y + GAP };
  if (lado === 'e') return { x: p.x + GAP, y: p.y };
  return { x: p.x - GAP, y: p.y };
}

function elegirLado(origen, destino) {
  const dx = centro(destino).x - centro(origen).x;
  const dy = centro(destino).y - centro(origen).y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'e' : 'w';
  return dy >= 0 ? 's' : 'n';
}

function dentroEstricto(x, y, r) {
  return x > r.ax - GAP + 0.01 && x < r.ax + r.aw + GAP - 0.01 &&
    y > r.ay - GAP + 0.01 && y < r.ay + r.ah + GAP - 0.01;
}

function segmentoLibre(x1, y1, x2, y2, r) {
  const rx0 = r.ax - GAP;
  const rx1 = r.ax + r.aw + GAP;
  const ry0 = r.ay - GAP;
  const ry1 = r.ay + r.ah + GAP;

  if (Math.abs(y1 - y2) < 0.001) {
    if (y1 <= ry0 + 0.01 || y1 >= ry1 - 0.01) return true;
    return !(Math.max(x1, x2) > rx0 + 0.01 && Math.min(x1, x2) < rx1 - 0.01);
  }
  if (x1 <= rx0 + 0.01 || x1 >= rx1 - 0.01) return true;
  return !(Math.max(y1, y2) > ry0 + 0.01 && Math.min(y1, y2) < ry1 - 0.01);
}

class Monticulo {
  constructor() {
    this.f = [];
    this.s = [];
  }

  get size() {
    return this.f.length;
  }

  push(f, s) {
    let i = this.f.length;
    this.f.push(f);
    this.s.push(s);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.f[p] <= this.f[i]) break;
      [this.f[p], this.f[i]] = [this.f[i], this.f[p]];
      [this.s[p], this.s[i]] = [this.s[i], this.s[p]];
      i = p;
    }
  }

  pop() {
    const f = this.f[0];
    const s = this.s[0];
    const uf = this.f.pop();
    const us = this.s.pop();
    if (this.f.length) {
      this.f[0] = uf;
      this.s[0] = us;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < this.f.length && this.f[l] < this.f[m]) m = l;
        if (r < this.f.length && this.f[r] < this.f[m]) m = r;
        if (m === i) break;
        [this.f[m], this.f[i]] = [this.f[i], this.f[m]];
        [this.s[m], this.s[i]] = [this.s[i], this.s[m]];
        i = m;
      }
    }
    return { f, s };
  }
}

function comprimir(puntos) {
  const limpios = [];
  for (const p of puntos) {
    const ultimo = limpios[limpios.length - 1];
    if (ultimo && Math.abs(ultimo[0] - p[0]) < 0.01 && Math.abs(ultimo[1] - p[1]) < 0.01) continue;
    limpios.push(p);
  }
  if (limpios.length < 3) return limpios;
  const salida = [limpios[0]];
  for (let i = 1; i < limpios.length - 1; i++) {
    const a = salida[salida.length - 1];
    const b = limpios[i];
    const c = limpios[i + 1];
    const colineal = (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(b[0] - c[0]) < 0.01) ||
      (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(b[1] - c[1]) < 0.01);
    if (!colineal) salida.push(b);
  }
  salida.push(limpios[limpios.length - 1]);
  return salida;
}

export function rutearAristas(nodos, aristas, pageWidth, pageHeight, opciones = {}) {
  const gap = opciones.gap ?? GAP;
  const porId = new Map(nodos.map((n) => [n.id, n]));
  const rects = nodos
    .filter((n) => !['group', 'lane'].includes(n.kind))
    .map((n) => absoluto(n, porId));

  const preparadas = aristas.map((arista, indice) => {
    const origen = rects.find((r) => r.id === arista.from);
    const destino = rects.find((r) => r.id === arista.to);
    if (!origen || !destino) return null;

    let salida = opciones.autoPorts ? undefined : arista.exit;
    let entrada = opciones.autoPorts ? undefined : arista.entry;
    if (!salida && entrada) salida = OPUESTO[entrada];
    if (!entrada && salida) entrada = OPUESTO[salida];
    if (!salida) salida = elegirLado(origen, destino);
    if (!entrada) entrada = OPUESTO[salida];

    const p1 = puerto(origen, salida);
    const p2 = puerto(destino, entrada);
    const inicio = desplazar(p1, salida);
    const fin = desplazar(p2, entrada);
    return { indice, arista, origen, destino, salida, entrada, inicio, fin };
  }).filter(Boolean);

  const xs = new Set([MARGEN_PAGINA, pageWidth - MARGEN_PAGINA]);
  const ys = new Set([MARGEN_PAGINA, pageHeight - MARGEN_PAGINA]);

  for (const r of rects) {
    xs.add(r.ax - gap);
    xs.add(r.ax + r.aw + gap);
    xs.add(r.ax + r.aw / 2);
    ys.add(r.ay - gap);
    ys.add(r.ay + r.ah + gap);
    ys.add(r.ay + r.ah / 2);
  }
  for (const p of preparadas) {
    xs.add(p.inicio.x);
    xs.add(p.fin.x);
    xs.add(p.arista.from === p.arista.to ? p.inicio.x : puerto(p.origen, p.salida).x);
    ys.add(p.inicio.y);
    ys.add(p.fin.y);
  }

  const ejeX = [...xs].sort((a, b) => a - b);
  const ejeY = [...ys].sort((a, b) => a - b);
  const nx = ejeX.length;
  const ny = ejeY.length;
  const indiceX = new Map(ejeX.map((v, i) => [v, i]));
  const indiceY = new Map(ejeY.map((v, i) => [v, i]));
  const uso = new Map();
  const resultados = new Map();

  function bloqueado(x, y) {
    return rects.some((r) => dentroEstricto(x, y, r));
  }

  function segmentoValido(x1, y1, x2, y2, origenId, destinoId) {
    return rects.every((r) => {
      if (r.id === origenId || r.id === destinoId) return true;
      return segmentoLibre(x1, y1, x2, y2, r);
    });
  }

  const DIRS = [
    { dx: 1, dy: 0, d: 0 },
    { dx: 0, dy: 1, d: 1 },
    { dx: -1, dy: 0, d: 2 },
    { dx: 0, dy: -1, d: 3 },
  ];

  for (const p of preparadas) {
    const i0 = indiceX.get(p.inicio.x);
    const j0 = indiceY.get(p.inicio.y);
    const i1 = indiceX.get(p.fin.x);
    const j1 = indiceY.get(p.fin.y);
    if (i0 == null || j0 == null || i1 == null || j1 == null) {
      console.warn(`ruta sin coordenadas: ${p.arista.from} -> ${p.arista.to}`);
      continue;
    }

    const estados = nx * ny * 5;
    const dist = new Float64Array(estados).fill(Infinity);
    const padre = new Int32Array(estados).fill(-1);
    const cerrado = new Uint8Array(estados);
    const heap = new Monticulo();

    const estado = (i, j, d) => ((i * ny + j) * 5) + d;
    const heuristica = (i, j) =>
      Math.abs(ejeX[i] - p.fin.x) + Math.abs(ejeY[j] - p.fin.y);

    const inicial = estado(i0, j0, 4);
    dist[inicial] = 0;
    heap.push(heuristica(i0, j0), inicial);

    let final = -1;
    while (heap.size) {
      const { s: actual } = heap.pop();
      if (cerrado[actual]) continue;
      cerrado[actual] = 1;

      const d = actual % 5;
      const resto = (actual - d) / 5;
      const j = resto % ny;
      const i = (resto - j) / ny;

      if (i === i1 && j === j1) {
        final = actual;
        break;
      }

      for (const dir of DIRS) {
        const ni = i + dir.dx;
        const nj = j + dir.dy;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const x = ejeX[ni];
        const y = ejeY[nj];
        if (bloqueado(x, y)) continue;
        if (!segmentoValido(ejeX[i], ejeY[j], x, y, p.origen.id, p.destino.id)) continue;

        let costo = Math.abs(x - ejeX[i]) + Math.abs(y - ejeY[j]);
        if (d !== 4 && d !== dir.d) costo += COSTO_GIRO;
        const clave = dir.dx !== 0
          ? `h:${Math.min(i, ni)}:${j}`
          : `v:${i}:${Math.min(j, nj)}`;
        costo += (uso.get(clave) ?? 0) * COSTO_REUSO;

        const siguiente = estado(ni, nj, dir.d);
        const nuevo = dist[actual] + costo;
        if (nuevo + 0.001 < dist[siguiente]) {
          dist[siguiente] = nuevo;
          padre[siguiente] = actual;
          heap.push(nuevo + heuristica(ni, nj), siguiente);
        }
      }
    }

    if (final < 0) {
      console.warn(`sin ruta: ${p.arista.from} -> ${p.arista.to}`);
      continue;
    }

    const crudos = [];
    let actual = final;
    while (actual !== -1) {
      const d = actual % 5;
      const resto = (actual - d) / 5;
      const j = resto % ny;
      const i = (resto - j) / ny;
      crudos.push([ejeX[i], ejeY[j]]);
      if (actual === inicial) break;
      const anterior = padre[actual];
      if (anterior >= 0) {
        const da = anterior % 5;
        const ra = (anterior - da) / 5;
        const ja = ra % ny;
        const ia = (ra - ja) / ny;
        const clave = ia !== i ? `h:${Math.min(ia, i)}:${j}` : `v:${i}:${Math.min(ja, j)}`;
        uso.set(clave, (uso.get(clave) ?? 0) + 1);
      }
      actual = anterior;
    }
    crudos.reverse();

    const puntos = comprimir(crudos).map(([x, y]) => [
      Math.round(x * 100) / 100,
      Math.round(y * 100) / 100,
    ]);
    resultados.set(p.indice, { points: puntos, exit: p.salida, entry: p.entrada });
  }

  return resultados;
}
