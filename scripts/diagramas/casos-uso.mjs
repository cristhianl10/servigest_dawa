const Y0 = 110;
const PASO = 78;
const ALTO_UC = 62;
const ANCHO_UC = 300;
const X_UC = 390;
const X_INC = 780;
const ANCHO_INC = 260;

const ACTORES = {
  cliente: {
    nombre: 'Cliente',
    descripcion: 'Consulta y da seguimiento a sus solicitudes',
    primarios: [
      'Iniciar sesión',
      'Recuperar contraseña',
      'Cerrar sesión',
      'Registrar solicitud',
      'Consultar solicitudes',
      'Editar solicitud',
      'Adjuntar archivo',
      'Cancelar solicitud',
      'Recibir notificaciones',
      'Consultar historial',
    ],
    incluye: [
      { fila: 3, etiqueta: 'Validar reglas de negocio y SLA' },
      { fila: 6, etiqueta: 'Validar tipo y tamaño del archivo' },
    ],
  },
  tecnico: {
    nombre: 'Técnico',
    descripcion: 'Atiende las solicitudes asignadas',
    primarios: [
      'Iniciar sesión',
      'Recuperar contraseña',
      'Cerrar sesión',
      'Consultar solicitudes asignadas',
      'Iniciar trabajo',
      'Cambiar estado',
      'Registrar comentario',
      'Adjuntar archivo',
      'Recibir notificaciones',
      'Ver dashboard',
      'Consultar historial',
    ],
    incluye: [
      { fila: 5, etiqueta: 'Validar reglas de negocio y SLA' },
      { fila: 6, etiqueta: 'Notificar cambio por SSE' },
    ],
  },
  coordinador: {
    nombre: 'Coordinador',
    descripcion: 'Aprueba, asigna y supervisa el servicio',
    primarios: [
      'Iniciar sesión',
      'Recuperar contraseña',
      'Consultar solicitudes',
      'Aprobar solicitud',
      'Asignar / reasignar técnico',
      'Cambiar estado',
      'Cerrar solicitud',
      'Reabrir solicitud',
      'Cancelar solicitud',
      'Registrar comentario',
      'Ver dashboard',
      'Recibir notificaciones',
      'Consultar historial',
    ],
    incluye: [
      { fila: 3, etiqueta: 'Validar reglas de negocio y SLA' },
      { fila: 6, etiqueta: 'Notificar cambio por SSE' },
    ],
  },
  administrador: {
    nombre: 'Administrador',
    descripcion: 'Administra catálogos, usuarios y parámetros',
    primarios: [
      'Iniciar sesión',
      'Recuperar contraseña',
      'Cerrar sesión',
      'Gestionar usuarios y roles',
      'Gestionar clientes, sedes y equipos',
      'Gestionar especialidades y categorías',
      'Configurar parámetros del sistema',
      'Consultar auditoría',
      'Reabrir solicitud',
      'Ver dashboard',
      'Recibir notificaciones',
    ],
    incluye: [
      { fila: 8, etiqueta: 'Notificar cambio por SSE' },
      { fila: 3, etiqueta: 'Validar permisos y datos' },
    ],
  },
};

function crearPagina(idActor, actor) {
  const n = actor.primarios.length;
  const ultimoAbajo = Y0 + (n - 1) * PASO + ALTO_UC;
  const abajoFrontera = ultimoAbajo + 40;
  const altoFrontera = abajoFrontera - 50;
  const altoPagina = abajoFrontera + 70;
  const centroActor = 50 + altoFrontera / 2;

  const nodos = [
    {
      id: `frontera-${idActor}`,
      kind: 'group',
      x: 340,
      y: 50,
      w: 740,
      h: altoFrontera,
      label: `<b>ServiGest Ecuador — casos de uso del ${actor.nombre}</b>`,
    },
    {
      id: `actor-${idActor}`,
      kind: 'actor',
      x: 130,
      y: centroActor - 45,
      w: 60,
      h: 90,
      label: actor.nombre,
    },
  ];

  const aristas = [];
  const primarios = [];

  actor.primarios.forEach((etiqueta, fila) => {
    const id = `uc-${idActor}-${fila + 1}`;
    primarios.push(id);
    nodos.push({
      id,
      x: X_UC,
      y: Y0 + fila * PASO,
      w: ANCHO_UC,
      h: ALTO_UC,
      label: etiqueta,
      style: 'fillColor=#e0f2fe;strokeColor=#0369a1;fontSize=10;',
    });
    aristas.push({
      id: `asoc-${idActor}-${fila + 1}`,
      from: `actor-${idActor}`,
      to: id,
      kind: 'straight',
      style: 'strokeColor=#94a3b8;strokeWidth=1;endArrow=none;',
    });
  });

  actor.incluye.forEach((item, i) => {
    const id = `inc-${idActor}-${i + 1}`;
    const yInc = Y0 + item.fila * PASO;
    nodos.push({
      id,
      x: X_INC,
      y: yInc,
      w: ANCHO_INC,
      h: ALTO_UC,
      label: item.etiqueta,
      style: 'fillColor=#fef3c7;strokeColor=#b45309;fontSize=10;',
    });

    const yOrigen = Y0 + item.fila * PASO + ALTO_UC / 2;
    const yDestino = yInc + ALTO_UC / 2;
    const canal = 742 - i * 14;
    aristas.push({
      id: `include-${idActor}-${i + 1}`,
      from: primarios[item.fila],
      to: id,
      kind: 'include',
      label: i === 0 ? '«include»' : '',
      exit: 'e',
      entry: 'w',
      points: [[canal, yOrigen], [canal, yDestino]],
    });
  });

  nodos.push({
    id: `nota-${idActor}`,
    kind: 'note',
    x: 40,
    y: abajoFrontera - 10,
    w: 280,
    h: 70,
    label: `<b>Actor: ${actor.nombre}</b><br>${actor.descripcion}.<br>Los casos compartidos se muestran con «include».`,
  });

  return {
    id: `casos-${idActor}`,
    name: `Casos de uso · ${actor.nombre}`,
    pageWidth: 1180,
    pageHeight: altoPagina,
    nodes: nodos,
    edges: aristas,
  };
}

export default Object.entries(ACTORES).map(([id, actor]) => ({
  file: `04-casos-de-uso-${id}.drawio`,
  ...crearPagina(id, actor),
}));
