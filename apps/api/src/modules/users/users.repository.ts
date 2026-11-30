/**
 * apps/api/src/modules/users/users.repository.ts
 * implementa el módulo users (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Prisma, type PrismaClient } from '@prisma/client';
import type { Rol, FiltroListaUsuarios } from '@servigest/shared';
import type {
  EntradaCrearUsuario,
  IRepositorioUsuarios,
  EntradaActualizarUsuario,
  ResultadoListaUsuarios,
  RegistroUsuario,
} from './users.service.ts';

/**
 * Define el tipo ClientePrismaSimilar para users.repository.
 */
type ClientePrismaSimilar = Pick<PrismaClient, 'user'>;

/**
 * Constante ROLE_IDS de configuración de users.repository.
 */
/**
 * Constante ROLE_IDS de configuración de users.repository.
 */
const ROLE_IDS: Record<Rol, number> = {
  ADMIN: 1,
  COORDINADOR: 2,
  TECNICO: 3,
  CLIENTE: 4,
};

/**
 * Convierte usuario en users.repository.
 * @param user - Valor de user.
 */
function mapearUsuario(user: {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  clientId: string | null;
  status: string;
  mustChangePassword: boolean;
  failedAttempts: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  role: { code: string };
  technician?: { id: string } | null;
}): RegistroUsuario {
  return {
    id: user.id,
    email: user.email,
    passwordHash: user.passwordHash,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role.code as Rol,
    clientId: user.clientId,
    status: user.status === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO',
    mustChangePassword: user.mustChangePassword,
    failedAttempts: user.failedAttempts,
    lockedUntil: user.lockedUntil,
    lastLoginAt: user.lastLoginAt,
    technicianId: user.technician?.id ?? null,
    createdAt: user.createdAt,
  };
}

/**
 * Constante USER_INCLUDE de configuración de users.repository.
 */
/**
 * Constante USER_INCLUDE de configuración de users.repository.
 */
const USER_INCLUDE = {
  role: { select: { code: true } },
  technician: { select: { id: true } },
} as const;

/**
 * Representa usuarios prisma del módulo users.repository.
 */
export class RepositorioUsuariosPrisma implements IRepositorioUsuarios {
  constructor(private readonly client: ClientePrismaSimilar) {}

  /**
   * Lista listar en users.repository.
   * @param filter - Valor de filter.
   */
  public async listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios> {
    const where: Prisma.UserWhereInput = {
      ...(filter.role ? { role: { code: filter.role } } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.search
        ? {
            OR: [
              { email: { contains: filter.search, mode: 'insensitive' } },
              { fullName: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.client.user.findMany({
        where,
        include: USER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.client.user.count({ where }),
    ]);

    return { items: rows.map(mapearUsuario), total };
  }

  /**
   * Busca por id en users.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroUsuario | null> {
    const user = await this.client.user.findUnique({ where: { id }, include: USER_INCLUDE });
    return user ? mapearUsuario(user) : null;
  }

  /**
   * Busca por correo en users.repository.
   * @param email - Valor de email.
   */
  public async buscarPorCorreo(email: string): Promise<RegistroUsuario | null> {
    const user = await this.client.user.findUnique({ where: { email }, include: USER_INCLUDE });
    return user ? mapearUsuario(user) : null;
  }

  /**
   * Crea crear en users.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearUsuario): Promise<RegistroUsuario> {
    const user = await this.client.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        fullName: input.fullName,
        phone: input.phone ?? null,
        roleId: ROLE_IDS[input.role],
        clientId: input.clientId,
        mustChangePassword: input.mustChangePassword,
        status: input.status,
      },
      include: USER_INCLUDE,
    });
    return mapearUsuario(user);
  }

  /**
   * Actualiza actualizar en users.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: EntradaActualizarUsuario): Promise<RegistroUsuario> {
    const user = await this.client.user.update({
      where: { id },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.role !== undefined ? { roleId: ROLE_IDS[input.role] } : {}),
        ...(input.clientId !== undefined ? { clientId: input.clientId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.passwordHash !== undefined ? { passwordHash: input.passwordHash } : {}),
        ...(input.mustChangePassword !== undefined
          ? { mustChangePassword: input.mustChangePassword }
          : {}),
      },
      include: USER_INCLUDE,
    });
    return mapearUsuario(user);
  }

  /**
   * Cuenta administradores activos en users.repository.
   */
  public async contarAdministradoresActivos(): Promise<number> {
    return this.client.user.count({
      where: { status: 'ACTIVO', role: { code: 'ADMIN' } },
    });
  }
}

/**
 * Representa usuarios memoria del módulo users.repository.
 */
export class RepositorioUsuariosMemoria implements IRepositorioUsuarios {
  private users = new Map<string, RegistroUsuario>();

  constructor(initialUsers: RegistroUsuario[] = []) {
    // Bucle: for (const user of initialUsers) { .
    for (const user of initialUsers) {
      this.users.set(user.id, { ...user });
    }
  }

  /**
   * Lista listar en users.repository.
   * @param filter - Valor de filter.
   */
  public async listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios> {
    const search = filter.search?.toLowerCase();
    const rows = Array.from(this.users.values())
      .filter((user) => !filter.role || user.role === filter.role)
      .filter((user) => !filter.status || user.status === filter.status)
      .filter(
        (user) =>
          !search ||
          user.email.toLowerCase().includes(search) ||
          user.fullName.toLowerCase().includes(search)
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: rows.slice(start, start + filter.pageSize).map((user) => ({ ...user })),
      total: rows.length,
    };
  }

  /**
   * Busca por id en users.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroUsuario | null> {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  /**
   * Busca por correo en users.repository.
   * @param email - Valor de email.
   */
  public async buscarPorCorreo(email: string): Promise<RegistroUsuario | null> {
    // Bucle: for (const user of this.users.values()) { .
    for (const user of this.users.values()) {
      // Condición: user.email.toLowerCase() === email.toLowerCase().
      if (user.email.toLowerCase() === email.toLowerCase()) return { ...user };
    }
    return null;
  }

  /**
   * Crea crear en users.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearUsuario): Promise<RegistroUsuario> {
    const user: RegistroUsuario = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      email: input.email,
      passwordHash: input.passwordHash,
      fullName: input.fullName,
      phone: input.phone ?? null,
      role: input.role,
      clientId: input.clientId,
      status: input.status,
      mustChangePassword: input.mustChangePassword,
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: null,
      technicianId: null,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return { ...user };
  }

  /**
   * Actualiza actualizar en users.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: EntradaActualizarUsuario): Promise<RegistroUsuario> {
    const user = this.users.get(id);
    // Condición: !user.
    if (!user) throw new Error('USUARIO_NO_ENCONTRADO');

    // Condición: input.fullName !== undefined.
    if (input.fullName !== undefined) user.fullName = input.fullName;
    // Condición: input.phone !== undefined.
    if (input.phone !== undefined) user.phone = input.phone;
    // Condición: input.role !== undefined.
    if (input.role !== undefined) user.role = input.role;
    // Condición: input.clientId !== undefined.
    if (input.clientId !== undefined) user.clientId = input.clientId;
    // Condición: input.status !== undefined.
    if (input.status !== undefined) user.status = input.status;
    // Condición: input.passwordHash !== undefined.
    if (input.passwordHash !== undefined) user.passwordHash = input.passwordHash;
    // Condición: input.mustChangePassword !== undefined.
    if (input.mustChangePassword !== undefined) {
      user.mustChangePassword = input.mustChangePassword;
    }
    return { ...user };
  }

  /**
   * Cuenta administradores activos en users.repository.
   */
  public async contarAdministradoresActivos(): Promise<number> {
    return Array.from(this.users.values()).filter(
      (user) => user.status === 'ACTIVO' && user.role === 'ADMIN'
    ).length;
  }
}
