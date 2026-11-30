/**
 * apps/api/src/modules/users/users.service.ts
 * implementa el módulo users (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type {
  CrearUsuarioDto,
  RegistroRol,
  Rol,
  ActualizarUsuarioDto,
  FiltroListaUsuarios,
} from '@servigest/shared';
import { ROLES } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import { UtilCriptografia } from '../auth/crypto.util.ts';
import type { RegistroUsuarioAutenticado } from '../auth/auth.service.ts';

/**
 * Describe la estructura de usuario usada en users.service.
 */
export interface RegistroUsuario extends RegistroUsuarioAutenticado {
  createdAt: Date;
}

/**
 * Describe la estructura de lista usuarios usada en users.service.
 */
export interface ResultadoListaUsuarios {
  items: RegistroUsuario[];
  total: number;
}

/**
 * Describe la estructura de crear usuario usada en users.service.
 */
export interface EntradaCrearUsuario {
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  role: Rol;
  clientId: string | null;
  mustChangePassword: boolean;
  status: 'ACTIVO' | 'INACTIVO';
}

/**
 * Describe la estructura de actualizar usuario usada en users.service.
 */
export interface EntradaActualizarUsuario {
  fullName?: string;
  phone?: string | null;
  role?: Rol;
  clientId?: string | null;
  status?: 'ACTIVO' | 'INACTIVO';
  passwordHash?: string;
  mustChangePassword?: boolean;
}

/**
 * Describe la estructura de repositorio usuarios usada en users.service.
 */
export interface IRepositorioUsuarios {
  /**
   * Lista listar en users.service.
   * @param filter - Valor de filter.
   */
  listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios>;
  /**
   * Busca por id en users.service.
   * @param id - Valor de id.
   */
  buscarPorId(id: string): Promise<RegistroUsuario | null>;
  /**
   * Busca por correo en users.service.
   * @param email - Valor de email.
   */
  buscarPorCorreo(email: string): Promise<RegistroUsuario | null>;
  /**
   * Crea crear en users.service.
   * @param input - Valor de input.
   */
  crear(input: EntradaCrearUsuario): Promise<RegistroUsuario>;
  /**
   * Actualiza actualizar en users.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizar(id: string, input: EntradaActualizarUsuario): Promise<RegistroUsuario>;
  /**
   * Cuenta administradores activos en users.service.
   */
  contarAdministradoresActivos(): Promise<number>;
}

/**
 * Constante ROLE_NAMES de configuración de users.service.
 */
/**
 * Constante ROLE_NAMES de configuración de users.service.
 */
const ROLE_NAMES: Record<Rol, string> = {
  ADMIN: 'Administrador del Sistema',
  COORDINADOR: 'Coordinador de Servicios',
  TECNICO: 'Personal Técnico de Mantenimiento',
  CLIENTE: 'Cliente / Solicitante',
};

/**
 * Representa usuarios del módulo users.service.
 */
export class ServicioUsuarios {
  constructor(private readonly repository: IRepositorioUsuarios) {}

  /**
   * Lista listar en users.service.
   * @param filter - Valor de filter.
   */
  public async listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios> {
    return this.repository.listar(filter);
  }

  /**
   * Obtiene por id en users.service.
   * @param id - Valor de id.
   */
  public async obtenerPorId(id: string): Promise<RegistroUsuario> {
    const user = await this.repository.buscarPorId(id);
    // Condición: !user.
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    return user;
  }

  /**
   * Crea crear en users.service.
   * @param input - Valor de input.
   */
  public async crear(input: CrearUsuarioDto): Promise<RegistroUsuario> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.repository.buscarPorCorreo(email);
    // Condición: existing.
    if (existing) {
      throw new ErrorDominio('EMAIL_DUPLICADO', 409, 'El correo ya se encuentra registrado.');
    }

    this.assertRoleClientConsistency(input.role, input.clientId ?? null);

    const passwordHash = await UtilCriptografia.hashPassword(input.temporaryPassword);
    return this.repository.crear({
      email,
      passwordHash,
      fullName: input.fullName.trim(),
      phone: input.phone ?? null,
      role: input.role,
      clientId: input.clientId ?? null,
      mustChangePassword: true,
      status: 'ACTIVO',
    });
  }

  /**
   * Actualiza actualizar en users.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: ActualizarUsuarioDto): Promise<RegistroUsuario> {
    const existing = await this.obtenerPorId(id);
    const nextRole = input.role ?? existing.role;
    const nextClientId =
      input.clientId !== undefined ? input.clientId : (existing.clientId ?? null);

    this.assertRoleClientConsistency(nextRole, nextClientId);

    const deactivating =
      (input.status === 'INACTIVO' && existing.status === 'ACTIVO') ||
      (nextRole !== 'ADMIN' && existing.role === 'ADMIN' && existing.status === 'ACTIVO');

    // Condición: deactivating && existing.role === 'ADMIN' && existing.status === 'ACTIVO'.
    if (deactivating && existing.role === 'ADMIN' && existing.status === 'ACTIVO') {
      const activeAdmins = await this.repository.contarAdministradoresActivos();
      // Condición: activeAdmins <= 1.
      if (activeAdmins <= 1) {
        throw new ErrorDominio(
          'ENTIDAD_EN_USO',
          409,
          'No se puede desactivar o cambiar de rol al último administrador activo.'
        );
      }
    }

    return this.repository.actualizar(id, {
      ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.clientId !== undefined ? { clientId: input.clientId } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    });
  }

  /**
   * Desactiva desactivar en users.service.
   * @param id - Valor de id.
   */
  public async desactivar(id: string): Promise<void> {
    const existing = await this.obtenerPorId(id);
    // Condición: existing.status === 'INACTIVO'.
    if (existing.status === 'INACTIVO') return;

    // Condición: existing.role === 'ADMIN'.
    if (existing.role === 'ADMIN') {
      const activeAdmins = await this.repository.contarAdministradoresActivos();
      // Condición: activeAdmins <= 1.
      if (activeAdmins <= 1) {
        throw new ErrorDominio(
          'ENTIDAD_EN_USO',
          409,
          'No se puede desactivar al último administrador activo.'
        );
      }
    }

    await this.repository.actualizar(id, { status: 'INACTIVO' });
  }

  /**
   * Lista roles en users.service.
   */
  public listarRoles(): RegistroRol[] {
    return ROLES.map((code, index) => ({
      id: index + 1,
      code,
      name: ROLE_NAMES[code],
    }));
  }

  /**
   * Realiza la operación role client consistency en users.service.
   * @param role - Valor de role.
   * @param clientId - Valor de clientId.
   */
  private assertRoleClientConsistency(role: Rol, clientId: string | null): void {
    // Condición: role === 'CLIENTE' && !clientId.
    if (role === 'CLIENTE' && !clientId) {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'Un usuario CLIENTE requiere clientId.',
        [{ field: 'clientId', issue: 'Obligatorio para el rol CLIENTE' }]
      );
    }
    // Condición: role !== 'CLIENTE' && clientId.
    if (role !== 'CLIENTE' && clientId) {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'Solo los usuarios CLIENTE pueden tener clientId.',
        [{ field: 'clientId', issue: 'No permitido para este rol' }]
      );
    }
  }
}
