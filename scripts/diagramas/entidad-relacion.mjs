const E = (id, x, y, w, h, nombre, campos) => ({
  id,
  kind: 'entity',
  x,
  y,
  w,
  h,
  label: `<b>${nombre}</b><br>${campos.join('<br>')}`,
  style: 'fontSize=8;spacing=4;',
});

export default {
  file: '05-entidad-relacion.drawio',
  id: 'entidad-relacion',
  name: 'Entidad-Relación',
  pageWidth: 2420,
  pageHeight: 1500,
  dx: 2420,
  dy: 1200,
  autoroute: true,
  autoPorts: true,
  nodes: [
    E('roles', 40, 40, 250, 120, 'roles', ['PK id : smallint', 'UQ code : varchar(20)', 'name : varchar(60)']),
    E('users', 330, 40, 300, 280, 'users', [
      'PK id : uuid', 'UQ email : citext', 'password_hash : text', 'full_name : varchar(120)',
      'FK role_id → roles', 'FK client_id → clients (nulo)', 'status : varchar(15)', 'must_change_password : bool',
      'failed_attempts : smallint', 'locked_until : timestamptz', 'last_login_at : timestamptz',
    ]),
    E('technicians', 670, 40, 290, 180, 'technicians', [
      'PK id : uuid', 'UQ FK user_id → users', 'UQ employee_code : varchar(20)',
      'availability : varchar(20)', 'max_concurrent_load : smallint',
    ]),
    E('specialties', 1000, 40, 260, 150, 'specialties', ['PK id : smallint', 'UQ code : varchar(30)', 'UQ name : varchar(100)', 'status : varchar(15)']),
    E('tech_spec', 1300, 40, 290, 140, 'technician_specialties', ['PK FK technician_id → technicians', 'PK FK specialty_id → specialties', 'level : varchar(15)']),
    E('categories', 1630, 40, 310, 180, 'service_categories', ['PK id : smallint', 'UQ code : varchar(30)', 'name : varchar(120)', 'FK specialty_id → specialties', 'default_priority : varchar(10)', 'status : varchar(15)']),
    E('statuses', 1980, 40, 290, 160, 'request_statuses', ['PK id : smallint', 'UQ code : varchar(20)', 'name : varchar(60)', 'is_terminal : bool', 'sort_order : smallint']),
    E('sequences', 1980, 240, 290, 110, 'request_code_sequences', ['PK period : varchar(6)', 'last_value : int']),

    E('clients', 40, 380, 310, 240, 'clients', [
      'PK id : uuid', 'UQ ruc : varchar(13)', 'business_name : varchar(160)', 'trade_name : varchar(160)',
      'email : citext', 'phone : varchar(20)', 'address : text', 'status : varchar(15)',
    ]),
    E('sites', 390, 380, 300, 220, 'client_sites', [
      'PK id : uuid', 'FK client_id → clients', 'UQ(client_id, name)', 'name : varchar(120)',
      'address : text', 'city : varchar(80)', 'contact_name / contact_phone', 'status : varchar(15)',
    ]),
    E('assets', 730, 380, 280, 200, 'assets', [
      'PK id : uuid', 'FK site_id → client_sites', 'UQ(site_id, code)', 'code : varchar(40)',
      'name : varchar(120)', 'asset_type : varchar(60)', 'serial_number : varchar(80)', 'status : varchar(20)',
    ]),

    E('requests', 780, 660, 390, 470, 'service_requests', [
      'PK id : uuid', 'UQ code : varchar(20)', 'FK client_id → clients', 'FK site_id → client_sites',
      'FK asset_id → assets (nulo)', 'FK category_id → service_categories', 'priority : varchar(10)',
      'FK status_id → request_statuses', 'description : text', 'resolution : text',
      'cancellation_reason : text', 'FK created_by → users', 'FK assigned_technician_id → technicians',
      'due_at : timestamptz', 'sla_paused_minutes : int', 'paused_at : timestamptz',
      'approved_at / assigned_at / started_at', 'resolved_at / closed_at : timestamptz', 'version : int',
    ]),

    E('assignments', 1210, 640, 310, 220, 'request_assignments', [
      'PK id : uuid', 'FK request_id → service_requests', 'FK technician_id → technicians',
      'FK assigned_by → users', 'reason : text', 'status : varchar(15)',
      'assigned_at : timestamptz', 'ended_at : timestamptz',
    ]),
    E('history', 1560, 640, 330, 230, 'request_history', [
      'PK id : bigint', 'FK request_id → service_requests', 'FK actor_id → users (nulo)',
      'action : varchar(30)', 'from_status / to_status', 'comment : text',
      'metadata : jsonb', 'created_at : timestamptz',
    ]),
    E('attachments', 1930, 640, 330, 220, 'request_attachments', [
      'PK id : uuid', 'FK request_id → service_requests', 'FK uploaded_by → users',
      'file_name : varchar(255)', 'mime_type : varchar(100)', 'size_bytes : int',
      'UQ storage_key : text', 'created_at : timestamptz',
    ]),

    E('notifications', 780, 1180, 330, 220, 'notifications', [
      'PK id : uuid', 'FK user_id → users', 'FK request_id → service_requests (nulo)',
      'type : varchar(40)', 'title : varchar(160)', 'body : text',
      'read_at : timestamptz', 'created_at : timestamptz',
    ]),
    E('refresh', 1150, 1180, 320, 190, 'refresh_tokens', [
      'PK id : uuid', 'FK user_id → users', 'UQ token_hash : text',
      'expires_at : timestamptz', 'revoked_at : timestamptz', 'created_at : timestamptz',
    ]),
    E('reset', 1510, 1180, 330, 190, 'password_reset_tokens', [
      'PK id : uuid', 'FK user_id → users', 'UQ token_hash : text',
      'expires_at : timestamptz', 'used_at : timestamptz', 'created_at : timestamptz',
    ]),
    E('params', 1880, 1180, 330, 170, 'system_parameters', [
      'PK key : varchar(60)', 'value : jsonb', 'description : text',
      'FK updated_by → users (nulo)', 'updated_at : timestamptz',
    ]),
    E('holidays', 1880, 920, 330, 100, 'holidays', ['PK date : date', 'name : varchar(120)']),

    { id: 'nota', kind: 'note', x: 40, y: 700, w: 300, h: 250, label: '<b>Convenciones</b><br>PK = clave primaria<br>FK = clave foránea<br>UQ = restricción única<br><br>Las relaciones usan notación<br>pata de gallo (crow\'s foot).<br><br>El detalle completo de tipos y<br>restricciones está en<br><b>apps/api/prisma/schema.prisma</b>.<br><br>Tablas de apoyo sin relaciones:<br>request_code_sequences, holidays.' },
  ],
  edges: [
    { from: 'roles', to: 'users', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'clients', to: 'users', kind: 'erOpcional', exit: 'n', entry: 's' },
    { from: 'users', to: 'technicians', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'specialties', to: 'tech_spec', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'technicians', to: 'tech_spec', kind: 'er', exit: 'e', entry: 'w', points: [[980, 260], [1280, 260]] },
    { from: 'specialties', to: 'categories', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'categories', to: 'requests', kind: 'er', exit: 's', entry: 'e', points: [[1790, 630], [1200, 630]] },
    { from: 'statuses', to: 'requests', kind: 'er', exit: 's', entry: 'e', points: [[2120, 620], [1200, 620]] },
    { from: 'clients', to: 'sites', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'sites', to: 'assets', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'clients', to: 'requests', kind: 'er', exit: 's', entry: 'w', points: [[190, 620], [750, 620]] },
    { from: 'sites', to: 'requests', kind: 'er', exit: 's', entry: 'n' },
    { from: 'assets', to: 'requests', kind: 'erOpcional', exit: 's', entry: 'n' },
    { from: 'users', to: 'requests', kind: 'er', exit: 's', entry: 'n', points: [[480, 620], [900, 620]] },
    { from: 'technicians', to: 'requests', kind: 'er', exit: 's', entry: 'n', points: [[830, 620], [940, 620]] },
    { from: 'requests', to: 'assignments', kind: 'er', exit: 'e', entry: 'w' },
    { from: 'technicians', to: 'assignments', kind: 'er', exit: 's', entry: 'n', points: [[920, 600], [1360, 600]] },
    { from: 'users', to: 'assignments', kind: 'er', exit: 'e', entry: 'n', points: [[700, 620], [1240, 620]] },
    { from: 'requests', to: 'history', kind: 'er', exit: 'e', entry: 'w', points: [[1190, 800], [1540, 800]] },
    { from: 'users', to: 'history', kind: 'erOpcional', exit: 'e', entry: 'n', points: [[700, 600], [1600, 600]] },
    { from: 'requests', to: 'attachments', kind: 'er', exit: 'e', entry: 'w', points: [[1190, 850], [1900, 850]] },
    { from: 'users', to: 'attachments', kind: 'er', exit: 'e', entry: 'n', points: [[700, 600], [2000, 600]] },
    { from: 'requests', to: 'notifications', kind: 'erOpcional', exit: 's', entry: 'n', points: [[900, 1150], [900, 1150]] },
    { from: 'users', to: 'notifications', kind: 'er', exit: 's', entry: 'n', points: [[600, 1160], [920, 1160]] },
    { from: 'users', to: 'refresh', kind: 'er', exit: 's', entry: 'n', points: [[620, 1160], [1300, 1160]] },
    { from: 'users', to: 'reset', kind: 'er', exit: 's', entry: 'n', points: [[640, 1160], [1660, 1160]] },
    { from: 'users', to: 'params', kind: 'erOpcional', exit: 's', entry: 'n', points: [[660, 1160], [2040, 1160]] },
  ],
};
