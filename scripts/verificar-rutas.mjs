import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rutearAristas } from './lib/enrutador.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(aqui, 'diagramas');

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

function cruza(x1, y1, x2, y2, r) {
  const rx0 = r.ax + 0.6;
  const rx1 = r.ax + r.aw - 0.6;
  const ry0 = r.ay + 0.6;
  const ry1 = r.ay + r.ah - 0.6;
  const loX = Math.min(x1, x2);
  const hiX = Math.max(x1, x2);
  const loY = Math.min(y1, y2);
  const hiY = Math.max(y1, y2);

  if (Math.abs(y1 - y2) < 0.01) {
    return y1 > ry0 && y1 < ry1 && hiX > rx0 && loX < rx1;
  }
  if (Math.abs(x1 - x2) < 0.01) {
    return x1 > rx0 && x1 < rx1 && hiY > ry0 && loY < ry1;
  }
  return true;
}

let fallos = 0;
for (const archivo of (await readdir(dir)).filter((f) => f.endsWith('.mjs')).sort()) {
  const modulo = await import(pathToFileURL(path.join(dir, archivo)).href);
  const diagramas = Array.isArray(modulo.default) ? modulo.default : [modulo.default];
  for (const d of diagramas) {
    for (const pagina of d.pages ?? [d]) {
      if (!pagina.autoroute) continue;
      const porId = new Map(pagina.nodes.map((n) => [n.id, n]));
      const rects = pagina.nodes
        .filter((n) => !['group', 'lane'].includes(n.kind))
        .map((n) => absoluto(n, porId));
      const rutas = rutearAristas(
        pagina.nodes,
        pagina.edges,
        pagina.pageWidth,
        pagina.pageHeight,
        { autoPorts: pagina.autoPorts }
      );

      console.log(`[${d.file} · ${pagina.name}] ${rutas.size}/${pagina.edges.length} rutas`);

      for (const [indice, ruta] of rutas) {
        const arista = pagina.edges[indice];
        for (let i = 0; i < ruta.points.length - 1; i++) {
          const [x1, y1] = ruta.points[i];
          const [x2, y2] = ruta.points[i + 1];
          if (Math.abs(x1 - x2) > 0.01 && Math.abs(y1 - y2) > 0.01) {
            console.log(`  diagonal ${arista.from} -> ${arista.to}: (${x1},${y1}) (${x2},${y2})`);
            fallos++;
          }
          for (const rect of rects) {
            if (cruza(x1, y1, x2, y2, rect)) {
              console.log(`  cruza ${rect.id} ${arista.from} -> ${arista.to}: (${x1},${y1}) (${x2},${y2})`);
              fallos++;
            }
          }
        }
      }
    }
  }
}

if (fallos) {
  console.log(`\n${fallos} problemas de ruteo`);
  process.exit(1);
}
console.log('\nRutas sin cruces sobre cuadros.');
