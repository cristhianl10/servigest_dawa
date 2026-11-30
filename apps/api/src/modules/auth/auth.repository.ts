/**
 * apps/api/src/modules/auth/auth.repository.ts
 * implementa el módulo auth (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { PrismaClient } from '@prisma/client';
import type { Rol, ActualizarPerfilDto } from '@servigest/shared';
import type {
  RegistroUsuarioAutenticado,
  IRepositorioAutenticacion,
  RegistroTokenRefresco,
  RegistroTokenRestablecimiento,
} from './auth.service.ts';

/**
 * Define el tipo ClientePrismaSimilar para auth.repository.
 */
type ClientePrismaSimilar = Pick<
  PrismaClient,
  'user' | 'refreshToken' | 'passwordResetToken'
>;

/**
 * Constante ROLE_IDS de configuración de auth.repository.
 */
/**
 * Constante ROLE_IDS de configuración de auth.repository.
 */
const ROLE_IDS: Record<Rol, number> = {
  ADMIN: 1,
  COORDINADOR: 2,
  TECNICO: 3,
  CLIENTE: 4,
};

/**
 * Convierte usuario en auth.repository.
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
  role: { code: string };
  technician?: { id: string } | null;
}): RegistroUsuarioAutenticado {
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
  };
}

/**
 * Representa autenticacion prisma del módulo auth.repository.
 */
export class RepositorioAutenticacionPrisma implements IRepositorioAutenticacion {
  private readonly client: ClientePrismaSimilar;

  constructor(client: ClientePrismaSimilar) {
    this.client = client;
  }

  /**
   * Busca usuario por correo en auth.repository.
   * @param email - Valor de email.
   */
  public async buscarUsuarioPorCorreo(email: string): Promise<RegistroUsuarioAutenticado | null> {
    const user = await this.client.user.findUnique({
      where: { email },
      include: { role: { select: { code: true } }, technician: { select: { id: true } } },
    });
    return user ? mapearUsuario(user) : null;
  }

  /**
   * Busca usuario por id en auth.repository.
   * @param id - Valor de id.
   */
  public async buscarUsuarioPorId(id: string): Promise<RegistroUsuarioAutenticado | null> {
    const user = await this.client.user.findUnique({
      where: { id },
      include: { role: { select: { code: true } }, technician: { select: { id: true } } },
    });
    return user ? mapearUsuario(user) : null;
  }

  /**
   * Realiza la operación intentos fallidos en auth.repository.
   * @param userId - Valor de userId.
   * @param attempts - Valor de attempts.
   * @param lockedUntil - Valor de lockedUntil.
   */
  public async incrementarIntentosFallidos(
    userId: string,
    attempts: number,
    lockedUntil: Date | null
  ): Promise<void> {
    await this.client.user.update({
      where: { id: userId },
      data: { failedAttempts: attempts, lockedUntil },
    });
  }

  /**
   * Registra inicio sesion exitoso en auth.repository.
   * @param userId - Valor de userId.
   */
  public async registrarInicioSesionExitoso(userId: string): Promise<void> {
    await this.client.user.update({
      where: { id: userId },
      data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
  }

  /**
   * Crea token refresco en auth.repository.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  public async crearTokenRefresco(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void> {
    await this.client.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  /**
   * Busca token refresco en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async buscarTokenRefresco(tokenHash: string): Promise<RegistroTokenRefresco | null> {
    const token = await this.client.refreshToken.findUnique({ where: { tokenHash } });
    // Condición: !token.
    if (!token) return null;
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      revokedAt: token.revokedAt,
    };
  }

  /**
   * Realiza la operación token refresco en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async revocarTokenRefresco(tokenHash: string): Promise<void> {
    await this.client.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Realiza la operación todos tokens refresco en auth.repository.
   * @param userId - Valor de userId.
   */
  public async revocarTodosTokensRefresco(userId: string): Promise<void> {
    await this.client.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Actualiza perfil en auth.repository.
   * @param userId - Valor de userId.
   * @param input - Valor de input.
   */
  public async actualizarPerfil(userId: string, input: ActualizarPerfilDto): Promise<RegistroUsuarioAutenticado> {
    const user = await this.client.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
      },
      include: { role: { select: { code: true } }, technician: { select: { id: true } } },
    });
    return mapearUsuario(user);
  }

  /**
   * Actualiza contraseña en auth.repository.
   * @param userId - Valor de userId.
   * @param passwordHash - Valor de passwordHash.
   */
  public async actualizarContrasena(userId: string, passwordHash: string): Promise<void> {
    await this.client.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    });
  }

  /**
   * Crea token restablecimiento en auth.repository.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  public async crearTokenRestablecimiento(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void> {
    await this.client.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  /**
   * Busca token restablecimiento en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async buscarTokenRestablecimiento(
    tokenHash: string
  ): Promise<RegistroTokenRestablecimiento | null> {
    const token = await this.client.passwordResetToken.findUnique({ where: { tokenHash } });
    // Condición: !token.
    if (!token) return null;
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      usedAt: token.usedAt,
    };
  }

  /**
   * Marca token restablecimiento usado en auth.repository.
   * @param id - Valor de id.
   */
  public async marcarTokenRestablecimientoUsado(id: string): Promise<void> {
    await this.client.passwordResetToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }
}

export { ROLE_IDS };

/**
 * Representa autenticacion memoria del módulo auth.repository.
 */
export class RepositorioAutenticacionMemoria implements IRepositorioAutenticacion {
  private users: Map<string, RegistroUsuarioAutenticado> = new Map();
  private refreshTokens: Map<string, RegistroTokenRefresco> = new Map(); // tokenHash -> Record
  private resetTokens: Map<string, RegistroTokenRestablecimiento> = new Map(); // tokenHash -> Record

  constructor(initialUsers: RegistroUsuarioAutenticado[] = []) {
    // Bucle: for (const u of initialUsers) { .
    for (const u of initialUsers) {
      this.users.set(u.id, { ...u });
    }
  }

  /**
   * Busca usuario por correo en auth.repository.
   * @param email - Valor de email.
   */
  public async buscarUsuarioPorCorreo(email: string): Promise<RegistroUsuarioAutenticado | null> {
    // Bucle: for (const u of this.users.values()) { .
    for (const u of this.users.values()) {
      // Condición: u.email.toLowerCase() === email.toLowerCase().
      if (u.email.toLowerCase() === email.toLowerCase()) {
        return { ...u };
      }
    }
    return null;
  }

  /**
   * Busca usuario por id en auth.repository.
   * @param id - Valor de id.
   */
  public async buscarUsuarioPorId(id: string): Promise<RegistroUsuarioAutenticado | null> {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  /**
   * Realiza la operación intentos fallidos en auth.repository.
   * @param userId - Valor de userId.
   * @param attempts - Valor de attempts.
   * @param lockedUntil - Valor de lockedUntil.
   */
  public async incrementarIntentosFallidos(
    userId: string,
    attempts: number,
    lockedUntil: Date | null
  ): Promise<void> {
    const user = this.users.get(userId);
    // Condición: user.
    if (user) {
      user.failedAttempts = attempts;
      user.lockedUntil = lockedUntil;
    }
  }

  /**
   * Registra inicio sesion exitoso en auth.repository.
   * @param userId - Valor de userId.
   */
  public async registrarInicioSesionExitoso(userId: string): Promise<void> {
    const user = this.users.get(userId);
    // Condición: user.
    if (user) {
      user.failedAttempts = 0;
      user.lockedUntil = null;
      user.lastLoginAt = new Date();
    }
  }

  /**
   * Crea token refresco en auth.repository.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  public async crearTokenRefresco(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void> {
    this.refreshTokens.set(tokenHash, {
      id: `rt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId,
      tokenHash,
      expiresAt,
      revokedAt: null,
    });
  }

  /**
   * Busca token refresco en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async buscarTokenRefresco(tokenHash: string): Promise<RegistroTokenRefresco | null> {
    const token = this.refreshTokens.get(tokenHash);
    return token ? { ...token } : null;
  }

  /**
   * Realiza la operación token refresco en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async revocarTokenRefresco(tokenHash: string): Promise<void> {
    const token = this.refreshTokens.get(tokenHash);
    // Condición: token && !token.revokedAt.
    if (token && !token.revokedAt) {
      token.revokedAt = new Date();
    }
  }

  /**
   * Realiza la operación todos tokens refresco en auth.repository.
   * @param userId - Valor de userId.
   */
  public async revocarTodosTokensRefresco(userId: string): Promise<void> {
    const now = new Date();
    // Bucle: for (const token of this.refreshTokens.values()) { .
    for (const token of this.refreshTokens.values()) {
      // Condición: token.userId === userId && !token.revokedAt.
      if (token.userId === userId && !token.revokedAt) {
        token.revokedAt = now;
      }
    }
  }

  /**
   * Actualiza perfil en auth.repository.
   * @param userId - Valor de userId.
   * @param input - Valor de input.
   */
  public async actualizarPerfil(userId: string, input: ActualizarPerfilDto): Promise<RegistroUsuarioAutenticado> {
    const user = this.users.get(userId);
    // Condición: !user.
    if (!user) {
      throw new Error('USUARIO_NO_ENCONTRADO');
    }
    // Condición: input.fullName !== undefined.
    if (input.fullName !== undefined) user.fullName = input.fullName;
    // Condición: input.phone !== undefined.
    if (input.phone !== undefined) user.phone = input.phone;
    return { ...user };
  }

  /**
   * Actualiza contraseña en auth.repository.
   * @param userId - Valor de userId.
   * @param passwordHash - Valor de passwordHash.
   */
  public async actualizarContrasena(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.get(userId);
    // Condición: !user.
    if (!user) {
      throw new Error('USUARIO_NO_ENCONTRADO');
    }
    user.passwordHash = passwordHash;
    user.mustChangePassword = false;
  }

  /**
   * Crea token restablecimiento en auth.repository.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  public async crearTokenRestablecimiento(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void> {
    this.resetTokens.set(tokenHash, {
      id: `prt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId,
      tokenHash,
      expiresAt,
      usedAt: null,
    });
  }

  /**
   * Busca token restablecimiento en auth.repository.
   * @param tokenHash - Valor de tokenHash.
   */
  public async buscarTokenRestablecimiento(
    tokenHash: string
  ): Promise<RegistroTokenRestablecimiento | null> {
    const token = this.resetTokens.get(tokenHash);
    return token ? { ...token } : null;
  }

  /**
   * Marca token restablecimiento usado en auth.repository.
   * @param id - Valor de id.
   */
  public async marcarTokenRestablecimientoUsado(id: string): Promise<void> {
    // Bucle: for (const token of this.resetTokens.values()) { .
    for (const token of this.resetTokens.values()) {
      // Condición: token.id === id.
      if (token.id === id) {
        token.usedAt = new Date();
      }
    }
  }
}
