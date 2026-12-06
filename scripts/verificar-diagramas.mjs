import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(aqui, 'diagramas');
const ignorar = new Set(['group', 'lane', 'note']);

for (const archivo of (await readdir(dir)).filter((f) => f.endsWith('.mjs')).sort()) {
  const modulo = await import(pathToFileURL(path.join(dir, archivo)).href);
  const diagramas = Array.isArray(modulo.default) ? modulo.default : [modulo.default];
  for (const d of diagramas) {
    for (const pagina of d.pages ?? [d]) {
      const etiqueta = `${d.file}${pagina.name ? ` · ${pagina.name}` : ''}`;
      const porId = new Map(pagina.nodes.map((n) => [n.id, n]));
      const abs = pagina.nodes.map((n) => {
        const p = n.parent ? porId.get(n.parent) : null;
        return {
          ...n,
          ax: (p?.x ?? 0) + (n.x ?? 0),
          ay: (p?.y ?? 0) + (n.y ?? 0),
          aw: n.w ?? 160,
          ah: n.h ?? 60,
        };
      });

      const fuera = abs.filter(
        (n) => n.ax < 0 || n.ay < 0 || n.ax + n.aw > pagina.pageWidth || n.ay + n.ah > pagina.pageHeight
      );
      if (fuera.length) console.log(`[${etiqueta}] fuera de pagina:`, fuera.map((n) => n.id).join(', '));

      const revisar = abs.filter((n) => !ignorar.has(n.kind));
      for (let i = 0; i < revisar.length; i++) {
        for (let j = i + 1; j < revisar.length; j++) {
          const a = revisar[i];
          const b = revisar[j];
          if ((a.parent ?? '1') !== (b.parent ?? '1')) continue;
          const solapeX = Math.min(a.ax + a.aw, b.ax + b.aw) - Math.max(a.ax, b.ax);
          const solapeY = Math.min(a.ay + a.ah, b.ay + b.ah) - Math.max(a.ay, b.ay);
          if (solapeX > 4 && solapeY > 4) {
            console.log(`[${etiqueta}] solape ${a.id} / ${b.id} (${Math.round(solapeX)}x${Math.round(solapeY)})`);
          }
        }
      }
      console.log(`[${etiqueta}] ${pagina.nodes.length} nodos, ${pagina.edges.length} aristas, pagina ${pagina.pageWidth}x${pagina.pageHeight}`);
    }
  }
}
