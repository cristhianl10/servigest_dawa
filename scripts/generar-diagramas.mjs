/**
 * Genera los diagramas .drawio de la documentacion a partir de los datos
 * declarativos de scripts/diagramas/*.mjs.
 *
 * Uso: node scripts/generar-diagramas.mjs
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rutearAristas } from './lib/enrutador.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const datosDir = path.join(aqui, 'diagramas');
const salidaDir = path.resolve(aqui, '..', 'docs', 'diagramas');

const PALETA = {
  ink: '#0f172a',
  slate: '#334155',
  line: '#475569',
  teal: '#0f766e',
  tealSoft: '#ccfbf1',
  sky: '#0369a1',
  skySoft: '#e0f2fe',
  amber: '#b45309',
  amberSoft: '#fef3c7',
  rose: '#be123c',
  roseSoft: '#ffe4e6',
  violet: '#6d28d9',
  violetSoft: '#ede9fe',
  slateSoft: '#f1f5f9',
  white: '#ffffff',
};

const ESTILOS = {
  actor:
    'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fillColor=#ffffff;strokeColor=#334155;fontSize=11;fontStyle=1;',
  usecase:
    `ellipse;html=1;whiteSpace=wrap;fillColor=${PALETA.skySoft};strokeColor=${PALETA.sky};fontSize=10;`,
  class:
    `rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=6;fillColor=${PALETA.slateSoft};strokeColor=${PALETA.slate};fontSize=10;`,
  entity:
    `rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=6;fillColor=#ecfeff;strokeColor=${PALETA.teal};fontSize=10;fontFamily=Consolas,monospace;`,
  process:
    `rounded=1;arcSize=18;whiteSpace=wrap;html=1;fillColor=${PALETA.skySoft};strokeColor=${PALETA.sky};fontSize=10;`,
  decision:
    `rhombus;whiteSpace=wrap;html=1;fillColor=${PALETA.amberSoft};strokeColor=${PALETA.amber};fontSize=10;`,
  start:
    'ellipse;html=1;fillColor=#0f172a;strokeColor=#0f172a;fontColor=#ffffff;fontSize=10;fontStyle=1;',
  end:
    'ellipse;html=1;fillColor=#be123c;strokeColor=#7f1d1d;fontColor=#ffffff;fontSize=11;fontStyle=1;',
  node:
    `rounded=0;whiteSpace=wrap;html=1;fillColor=${PALETA.slateSoft};strokeColor=${PALETA.slate};fontSize=10;`,
  server:
    `rounded=0;whiteSpace=wrap;html=1;fillColor=#e2e8f0;strokeColor=${PALETA.slate};fontSize=10;fontStyle=1;`,
  cloud:
    `ellipse;shape=cloud;whiteSpace=wrap;html=1;fillColor=${PALETA.white};strokeColor=${PALETA.sky};fontSize=10;`,
  db:
    `shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=14;fillColor=${PALETA.violetSoft};strokeColor=${PALETA.violet};fontSize=10;`,
  disk:
    `shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=10;fillColor=${PALETA.amberSoft};strokeColor=${PALETA.amber};fontSize=10;`,
  lane:
    `swimlane;whiteSpace=wrap;html=1;startSize=36;horizontal=1;fillColor=${PALETA.slateSoft};swimlaneFillColor=#ffffff;strokeColor=#cbd5e1;verticalAlign=middle;fontStyle=1;fontSize=12;container=1;collapsible=0;`,
  group:
    `rounded=1;whiteSpace=wrap;html=1;fillColor=${PALETA.slateSoft};strokeColor=#94a3b8;verticalAlign=top;fontStyle=1;fontSize=11;container=1;collapsible=0;`,
  package:
    'rounded=0;whiteSpace=wrap;html=1;dashed=1;fillColor=#fafafa;strokeColor=#94a3b8;verticalAlign=top;fontStyle=1;fontSize=11;container=1;collapsible=0;',
  note:
    `shape=note;whiteSpace=wrap;html=1;size=14;fillColor=#fffbeb;strokeColor=${PALETA.amber};fontSize=9;align=left;spacing=4;`,
  enum:
    `rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=6;fillColor=${PALETA.violetSoft};strokeColor=${PALETA.violet};fontSize=10;`,
  interface:
    `rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=6;fillColor=${PALETA.amberSoft};strokeColor=${PALETA.amber};fontSize=10;`,
};

const FLECHAS = {
  normal:
    'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#475569;strokeWidth=1.2;fontSize=9;labelBackgroundColor=#ffffff;',
  straight:
    'edgeStyle=none;html=1;endArrow=block;endFill=1;strokeColor=#475569;strokeWidth=1.2;fontSize=9;labelBackgroundColor=#ffffff;',
  sequence:
    'edgeStyle=none;html=1;endArrow=block;endFill=1;strokeColor=#334155;strokeWidth=1;fontSize=9;labelBackgroundColor=#ffffff;',
  retorno:
    'edgeStyle=none;html=1;endArrow=open;endFill=0;dashed=1;strokeColor=#64748b;strokeWidth=1;fontSize=9;labelBackgroundColor=#ffffff;',
  vida:
    'edgeStyle=none;html=1;endArrow=none;dashed=1;strokeColor=#94a3b8;strokeWidth=1;',
  include:
    'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=open;endFill=0;dashed=1;strokeColor=#64748b;strokeWidth=1;fontSize=9;labelBackgroundColor=#ffffff;',
  er:
    'edgeStyle=entityRelationEdgeStyle;rounded=0;html=1;startArrow=ERmandOne;startFill=0;endArrow=ERmany;endFill=0;strokeColor=#0f766e;strokeWidth=1.1;fontSize=8;labelBackgroundColor=#ffffff;',
  erOpcional:
    'edgeStyle=entityRelationEdgeStyle;rounded=0;html=1;startArrow=ERzeroToOne;startFill=0;endArrow=ERmany;endFill=0;strokeColor=#0f766e;strokeWidth=1.1;fontSize=8;labelBackgroundColor=#ffffff;',
  herencia:
    'edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=block;endFill=0;strokeColor=#475569;strokeWidth=1.2;fontSize=9;',
  implementa:
    'edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=block;endFill=0;dashed=1;strokeColor=#475569;strokeWidth=1.2;fontSize=9;',
  dependencia:
    'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=open;endFill=0;dashed=1;strokeColor=#64748b;strokeWidth=1;fontSize=9;',
};

const PUERTOS = { n: [0.5, 0], s: [0.5, 1], e: [1, 0.5], w: [0, 0.5] };

function escapar(valor) {
  return String(valor)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\r\n', '\n')
    .replaceAll('\n', '&#10;');
}

function estiloNodo(nodo) {
  const base = ESTILOS[nodo.kind ?? 'node'] ?? ESTILOS.node;
  return base + (nodo.style ?? '');
}

function celdasNodo(nodo, padrePorDefecto = '1') {
  const padre = nodo.parent ?? padrePorDefecto;
  const valor = nodo.label ?? '';
  return (
    `<mxCell id="${escapar(nodo.id)}" value="${escapar(valor)}" ` +
    `style="${escapar(estiloNodo(nodo))}" vertex="1" parent="${escapar(padre)}">` +
    `<mxGeometry x="${nodo.x ?? 0}" y="${nodo.y ?? 0}" width="${nodo.w ?? 160}" ` +
    `height="${nodo.h ?? 60}" as="geometry"${nodo.relative ? ' relative="1"' : ''}/>` +
    `</mxCell>`
  );
}

function celdasArista(arista) {
  let estilo = FLECHAS[arista.kind ?? 'normal'] ?? FLECHAS.normal;
  if (arista.dashed && !estilo.includes('dashed=1')) estilo += 'dashed=1;';
  if (arista.startArrow) estilo += `startArrow=${arista.startArrow};startFill=${arista.startFill ?? 0};`;
  if (arista.endArrow) estilo += `endArrow=${arista.endArrow};endFill=${arista.endFill ?? 0};`;
  if (arista.exit && PUERTOS[arista.exit]) {
    const [x, y] = PUERTOS[arista.exit];
    estilo += `exitX=${x};exitY=${y};exitDx=0;exitDy=0;`;
  }
  if (arista.entry && PUERTOS[arista.entry]) {
    const [x, y] = PUERTOS[arista.entry];
    estilo += `entryX=${x};entryY=${y};entryDx=0;entryDy=0;`;
  }
  if (arista.style) estilo += arista.style;
  if (arista.ruteada) {
    estilo = estilo.replace(/edgeStyle=[^;]*;/g, '');
    estilo += 'edgeStyle=none;rounded=0;';
  }

  const puntos = (arista.points ?? [])
    .map(([x, y]) => `<mxPoint x="${x}" y="${y}"/>`)
    .join('');

  return (
    `<mxCell id="e-${escapar(arista.id)}" value="${escapar(arista.label ?? '')}" ` +
    `style="${escapar(estilo)}" edge="1" parent="${escapar(arista.parent ?? '1')}" ` +
    `source="${escapar(arista.from)}" target="${escapar(arista.to)}">` +
    `<mxGeometry relative="1" as="geometry">${puntos ? `<Array as="points">${puntos}</Array>` : ''}</mxGeometry>` +
    `</mxCell>`
  );
}

function generarDiagrama(datos, indice = 0) {
  const pageWidth = datos.pageWidth ?? 1600;
  const pageHeight = datos.pageHeight ?? 1200;
  const rutas = datos.autoroute
    ? rutearAristas(datos.nodes ?? [], datos.edges ?? [], pageWidth, pageHeight, {
        autoPorts: datos.autoPorts,
      })
    : null;

  const nodos = (datos.nodes ?? []).map((n) => celdasNodo(n)).join('\n        ');
  const aristas = (datos.edges ?? [])
    .map((e, i) => {
      const ruta = rutas?.get(i);
      return celdasArista({
        id: e.id ?? `${i + 1}`,
        ...e,
        ...(ruta
          ? {
              points: ruta.points,
              exit: ruta.exit,
              entry: ruta.entry,
              ruteada: true,
            }
          : {}),
      });
    })
    .join('\n        ');

  return `  <diagram id="${escapar(datos.id ?? `pagina-${indice + 1}`)}" name="${escapar(datos.name ?? `Página ${indice + 1}`)}">
    <mxGraphModel dx="${datos.dx ?? 1600}" dy="${datos.dy ?? 1000}" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${pageWidth}" pageHeight="${pageHeight}" math="0" shadow="0" background="#ffffff">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        ${nodos}
        ${aristas}
      </root>
    </mxGraphModel>
  </diagram>`;
}

function generarXml(datos) {
  const paginas = datos.pages ?? [datos];
  return `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="app.diagrams.net" agent="ServiGest" version="24.7.17" type="device">
${paginas.map((pagina, i) => generarDiagrama(pagina, i)).join('\n')}
</mxfile>
`;
}

await mkdir(salidaDir, { recursive: true });
const archivos = (await readdir(datosDir)).filter((f) => f.endsWith('.mjs')).sort();

for (const archivo of archivos) {
  const modulo = await import(pathToFileURL(path.join(datosDir, archivo)).href);
  const diagramas = Array.isArray(modulo.default) ? modulo.default : [modulo.default];
  for (const datos of diagramas) {
    const destino = path.join(salidaDir, datos.file);
    await writeFile(destino, generarXml(datos), 'utf8');
    console.log(`ok ${path.relative(process.cwd(), destino)}`);
  }
}
