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

export interface RegistroUsuario extends RegistroUsuarioAutenticado {
  createdAt: Date;
}

export interface ResultadoListaUsuarios {
  items: RegistroUsuario[];
  total: number;
}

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

export interface EntradaActualizarUsuario {
  fullName?: string;
  phone?: string | null;
  role?: Rol;
  clientId?: string | null;
  status?: 'ACTIVO' | 'INACTIVO';
  passwordHash?: string;
  mustChangePassword?: boolean;
}

export interface IRepositorioUsuarios {
  listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios>;
  buscarPorId(id: string): Promise<RegistroUsuario | null>;
  buscarPorCorreo(email: string): Promise<RegistroUsuario | null>;
  crear(input: EntradaCrearUsuario): Promise<RegistroUsuario>;
  actualizar(id: string, input: EntradaActualizarUsuario): Promise<RegistroUsuario>;
  contarAdministradoresActivos(): Promise<number>;
}

const ROLE_NAMES: Record<Rol, string> = {
  ADMIN: 'Administrador del Sistema',
  COORDINADOR: 'Coordinador de Servicios',
  TECNICO: 'Personal Técnico de Mantenimiento',
  CLIENTE: 'Cliente / Solicitante',
};

export class ServicioUsuarios {
  constructor(private readonly repository: IRepositorioUsuarios) {}

  public async listar(filter: FiltroListaUsuarios): Promise<ResultadoListaUsuarios> {
    return this.repository.listar(filter);
  }

  public async obtenerPorId(id: string): Promise<RegistroUsuario> {
    const user = await this.repository.buscarPorId(id);
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    return user;
  }

  public async crear(input: CrearUsuarioDto): Promise<RegistroUsuario> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.repository.buscarPorCorreo(email);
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

  public async actualizar(id: string, input: ActualizarUsuarioDto): Promise<RegistroUsuario> {
    const existing = await this.obtenerPorId(id);
    const nextRole = input.role ?? existing.role;
    const nextClientId =
      input.clientId !== undefined ? input.clientId : (existing.clientId ?? null);

    this.assertRoleClientConsistency(nextRole, nextClientId);

    const deactivating =
      (input.status === 'INACTIVO' && existing.status === 'ACTIVO') ||
      (nextRole !== 'ADMIN' && existing.role === 'ADMIN' && existing.status === 'ACTIVO');

    if (deactivating && existing.role === 'ADMIN' && existing.status === 'ACTIVO') {
      const activeAdmins = await this.repository.contarAdministradoresActivos();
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

  public async desactivar(id: string): Promise<void> {
    const existing = await this.obtenerPorId(id);
    if (existing.status === 'INACTIVO') return;

    if (existing.role === 'ADMIN') {
      const activeAdmins = await this.repository.contarAdministradoresActivos();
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

  public listarRoles(): RegistroRol[] {
    return ROLES.map((code, index) => ({
      id: index + 1,
      code,
      name: ROLE_NAMES[code],
    }));
  }

  private assertRoleClientConsistency(role: Rol, clientId: string | null): void {
    if (role === 'CLIENTE' && !clientId) {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'Un usuario CLIENTE requiere clientId.',
        [{ field: 'clientId', issue: 'Obligatorio para el rol CLIENTE' }]
      );
    }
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
