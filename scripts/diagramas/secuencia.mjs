const ACTORES = [
  { id: 'cliente', nombre: 'Cliente', x: 100, w: 150 },
  { id: 'coordinador', nombre: 'Coordinador', x: 285, w: 150 },
  { id: 'tecnico', nombre: 'Técnico', x: 470, w: 150 },
  { id: 'spa', nombre: 'SPA React', x: 680, w: 150 },
  { id: 'api', nombre: 'API Express', x: 895, w: 150 },
  { id: 'dominio', nombre: 'Dominio<br/>(SLA + estados)', x: 1110, w: 150 },
  { id: 'bd', nombre: 'PostgreSQL', x: 1320, w: 140 },
  { id: 'sse', nombre: 'Hub SSE', x: 1505, w: 130 },
];

const MENSAJES = [
  { from: 'cliente', to: 'spa', texto: '1. Inicia sesión' },
  { from: 'spa', to: 'api', texto: '2. POST /auth/login' },
  { from: 'api', to: 'bd', texto: '3. Verificar usuario y hash' },
  { from: 'api', to: 'bd', texto: '4. Guardar refresh token' },
  { from: 'api', to: 'spa', texto: '5. access + refresh + rol', retorno: true },
  { from: 'spa', to: 'cliente', texto: '6. Dashboard por rol', retorno: true },
  { from: 'cliente', to: 'spa', texto: '7. Registrar solicitud' },
  { from: 'spa', to: 'api', texto: '8. POST /solicitudes (JWT)' },
  { from: 'api', to: 'dominio', texto: '9. Validar datos y calcular SLA' },
  { from: 'api', to: 'dominio', texto: '10. Reglas de dominio + código SOL' },
  { from: 'dominio', to: 'api', texto: '11. prioridad, dueAt, código', retorno: true },
  { from: 'api', to: 'bd', texto: '12. INSERT REGISTRADA + historial' },
  { from: 'bd', to: 'api', texto: '13. solicitud creada', retorno: true },
  { from: 'api', to: 'sse', texto: '14. SSE: SOLICITUD_REGISTRADA' },
  { from: 'sse', to: 'coordinador', texto: '15. notificación en vivo', retorno: true },
  { from: 'coordinador', to: 'spa', texto: '16. Aprobar y asignar técnico' },
  { from: 'spa', to: 'api', texto: '17. PATCH /:id/estado' },
  { from: 'api', to: 'dominio', texto: '18. Validar transición y rol' },
  { from: 'dominio', to: 'api', texto: '19. transición autorizada', retorno: true },
  { from: 'api', to: 'bd', texto: '20. UPDATE estado + asignación' },
  { from: 'api', to: 'sse', texto: '21. SSE: ASIGNACION' },
  { from: 'sse', to: 'tecnico', texto: '22. nueva asignación', retorno: true },
  { from: 'tecnico', to: 'spa', texto: '23. Iniciar y resolver' },
  { from: 'spa', to: 'api', texto: '24. PATCH EN_PROCESO / RESUELTA' },
  { from: 'api', to: 'bd', texto: '25. Guardar resolución y fechas' },
  { from: 'api', to: 'sse', texto: '26. SSE: CAMBIO_ESTADO' },
  { from: 'sse', to: 'cliente', texto: '27. solicitud resuelta', retorno: true },
  { from: 'coordinador', to: 'spa', texto: '28. Validar y cerrar' },
  { from: 'spa', to: 'api', texto: '29. PATCH CERRADA' },
  { from: 'api', to: 'bd', texto: '30. UPDATE CERRADA + historial' },
  { from: 'api', to: 'spa', texto: '31. 200 OK + solicitud', retorno: true },
];

const Y0 = 170;
const DY = 43;

const nodos = [];
const aristas = [];

for (const a of ACTORES) {
  nodos.push({
    id: `h-${a.id}`,
    kind: 'node',
    x: a.x - a.w / 2,
    y: 45,
    w: a.w,
    h: 58,
    label: `<b>${a.nombre}</b>`,
    style: 'fillColor=#0f172a;strokeColor=#0f172a;fontColor=#ffffff;fontSize=10;',
  });
  nodos.push({ id: `f-${a.id}`, x: a.x, y: Y0 + MENSAJES.length * DY + 20, w: 1, h: 1, label: '', style: 'fillColor=none;strokeColor=none;' });
  aristas.push({ from: `h-${a.id}`, to: `f-${a.id}`, kind: 'vida', exit: 's', entry: 'n' });
}

MENSAJES.forEach((m, i) => {
  const y = Y0 + i * DY;
  const origen = ACTORES.find((a) => a.id === m.from);
  const destino = ACTORES.find((a) => a.id === m.to);
  const idOrigen = `a-${m.from}-${i}`;
  const idDestino = `a-${m.to}-${i}`;
  nodos.push({ id: idOrigen, x: origen.x, y, w: 1, h: 1, label: '', style: 'fillColor=none;strokeColor=none;' });
  nodos.push({ id: idDestino, x: destino.x, y, w: 1, h: 1, label: '', style: 'fillColor=none;strokeColor=none;' });
  aristas.push({
    from: idOrigen,
    to: idDestino,
    kind: m.retorno ? 'retorno' : 'sequence',
    label: m.texto,
    style: 'fontSize=8;verticalAlign=bottom;labelBackgroundColor=#ffffff;',
  });
});

export default {
  file: '02-secuencia.drawio',
  id: 'secuencia',
  name: 'Secuencia - ciclo de una solicitud',
  pageWidth: 1650,
  pageHeight: 1680,
  dx: 1650,
  dy: 1100,
  nodes: [
    ...nodos,
    {
      id: 'leyenda',
      kind: 'note',
      x: 40,
      y: 1560,
      w: 760,
      h: 75,
      label:
        '<b>Lectura del diagrama</b><br>Líneas continuas: llamadas. Líneas discontinuas: respuestas.<br>El JWT viaja en la cabecera Authorization; el refresh token renueva la sesión.<br>El dominio valida cada transición y el historial registra al actor y el cambio.',
    },
  ],
  edges: aristas,
};
