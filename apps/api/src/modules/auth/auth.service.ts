/**
 * apps/api/src/modules/auth/auth.service.ts
 * implementa el módulo auth (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { Rol, ActualizarPerfilDto } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import { UtilCriptografia } from './crypto.util.ts';

/**
 * Describe la estructura de usuario autenticado usada en auth.service.
 */
export interface RegistroUsuarioAutenticado {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  role: Rol;
  clientId: string | null;
  status: 'ACTIVO' | 'INACTIVO';
  mustChangePassword: boolean;
  failedAttempts: number;
  lockedUntil?: Date | null;
  lastLoginAt?: Date | null;
  technicianId?: string | null;
}

/**
 * Describe la estructura de token refresco usada en auth.service.
 */
export interface RegistroTokenRefresco {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt?: Date | null;
}

/**
 * Describe la estructura de token restablecimiento usada en auth.service.
 */
export interface RegistroTokenRestablecimiento {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date | null;
}

/**
 * Describe la estructura de repositorio autenticacion usada en auth.service.
 */
export interface IRepositorioAutenticacion {
  /**
   * Busca usuario por correo en auth.service.
   * @param email - Valor de email.
   */
  buscarUsuarioPorCorreo(email: string): Promise<RegistroUsuarioAutenticado | null>;
  /**
   * Busca usuario por id en auth.service.
   * @param id - Valor de id.
   */
  buscarUsuarioPorId(id: string): Promise<RegistroUsuarioAutenticado | null>;
  /**
   * Realiza la operación intentos fallidos en auth.service.
   * @param userId - Valor de userId.
   * @param attempts - Valor de attempts.
   * @param lockedUntil - Valor de lockedUntil.
   */
  incrementarIntentosFallidos(userId: string, attempts: number, lockedUntil: Date | null): Promise<void>;
  /**
   * Registra inicio sesion exitoso en auth.service.
   * @param userId - Valor de userId.
   */
  registrarInicioSesionExitoso(userId: string): Promise<void>;
  /**
   * Crea token refresco en auth.service.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  crearTokenRefresco(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  /**
   * Busca token refresco en auth.service.
   * @param tokenHash - Valor de tokenHash.
   */
  buscarTokenRefresco(tokenHash: string): Promise<RegistroTokenRefresco | null>;
  /**
   * Realiza la operación token refresco en auth.service.
   * @param tokenHash - Valor de tokenHash.
   */
  revocarTokenRefresco(tokenHash: string): Promise<void>;
  /**
   * Realiza la operación todos tokens refresco en auth.service.
   * @param userId - Valor de userId.
   */
  revocarTodosTokensRefresco(userId: string): Promise<void>;
  /**
   * Actualiza perfil en auth.service.
   * @param userId - Valor de userId.
   * @param input - Valor de input.
   */
  actualizarPerfil(userId: string, input: ActualizarPerfilDto): Promise<RegistroUsuarioAutenticado>;
  /**
   * Actualiza contraseña en auth.service.
   * @param userId - Valor de userId.
   * @param passwordHash - Valor de passwordHash.
   */
  actualizarContrasena(userId: string, passwordHash: string): Promise<void>;
  /**
   * Crea token restablecimiento en auth.service.
   * @param userId - Valor de userId.
   * @param tokenHash - Valor de tokenHash.
   * @param expiresAt - Valor de expiresAt.
   */
  crearTokenRestablecimiento(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  /**
   * Busca token restablecimiento en auth.service.
   * @param tokenHash - Valor de tokenHash.
   */
  buscarTokenRestablecimiento(tokenHash: string): Promise<RegistroTokenRestablecimiento | null>;
  /**
   * Marca token restablecimiento usado en auth.service.
   * @param id - Valor de id.
   */
  marcarTokenRestablecimientoUsado(id: string): Promise<void>;
}

/**
 * Describe la estructura de servicio autenticacion usada en auth.service.
 */
export interface OpcionesServicioAutenticacion {
  alSolicitarRestablecimiento?: (email: string, rawToken: string) => Promise<void> | void;
}

/**
 * Describe la estructura de inicio sesion usada en auth.service.
 */
export interface ResultadoInicioSesion {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: Rol;
    clientId: string | null;
    mustChangePassword: boolean;
  };
}

/**
 * Describe la estructura de refresco usada en auth.service.
 */
export interface ResultadoRefresco {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Representa autenticacion del módulo auth.service.
 */
export class ServicioAutenticacion {
  private readonly repository: IRepositorioAutenticacion;
  private readonly alSolicitarRestablecimiento?: OpcionesServicioAutenticacion['alSolicitarRestablecimiento'];

  constructor(repository: IRepositorioAutenticacion, options: OpcionesServicioAutenticacion = {}) {
    this.repository = repository;
    this.alSolicitarRestablecimiento = options.alSolicitarRestablecimiento;
  }

  /**
   * Inicia sesion en auth.service.
   * @param email - Valor de email.
   * @param password - Valor de password.
   */
  public async iniciarSesion(email: string, password: string): Promise<ResultadoInicioSesion> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.repository.buscarUsuarioPorCorreo(normalizedEmail);

    // Mensaje genérico para no filtrar existencia de correo (NFR-SEG-01 / RF-AUTH-01)
    if (!user) {
      throw new ErrorDominio('CREDENCIALES_INVALIDAS', 401, 'Credenciales de acceso no válidas.');
    }

    // Condición: user.status !== 'ACTIVO'.
    if (user.status !== 'ACTIVO') {
      throw new ErrorDominio('USUARIO_INACTIVO', 403, 'El usuario se encuentra inactivo en la plataforma.');
    }

    const now = new Date();
    // Condición: user.lockedUntil && user.lockedUntil > now.
    if (user.lockedUntil && user.lockedUntil > now) {
      throw new ErrorDominio(
        'DEMASIADOS_INTENTOS',
        429,
        'La cuenta se encuentra bloqueada temporalmente por exceso de intentos fallidos. Intente más tarde.'
      );
    }

    const isValidPassword = await UtilCriptografia.verifyPassword(password, user.passwordHash);
    // Condición: !isValidPassword.
    if (!isValidPassword) {
      const attempts = user.failedAttempts + 1;
      const lockedUntil = attempts >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null;
      await this.repository.incrementarIntentosFallidos(user.id, attempts, lockedUntil);

      throw new ErrorDominio('CREDENCIALES_INVALIDAS', 401, 'Credenciales de acceso no válidas.');
    }

    // Éxito: resetear intentos y actualizar último login
    await this.repository.registrarInicioSesionExitoso(user.id);

    // Generar tokens
    const accessToken = UtilCriptografia.signJwt({
      sub: user.id,
      role: user.role,
      clientId: user.clientId,
      technicianId: user.technicianId ?? null,
    });

    const { raw: rawRefreshToken, hash: refreshTokenHash } = UtilCriptografia.generateRefreshToken();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 días (NFR-SEG-02)

    await this.repository.crearTokenRefresco(user.id, refreshTokenHash, expiresAt);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 900,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        clientId: user.clientId,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  /**
   * Renueva refrescar en auth.service.
   * @param rawRefreshToken - Valor de rawRefreshToken.
   */
  public async refrescar(rawRefreshToken: string): Promise<ResultadoRefresco> {
    // Condición: !rawRefreshToken || rawRefreshToken.trim().length === 0.
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new ErrorDominio('REFRESH_INVALIDO', 401, 'Token de actualización no proporcionado.');
    }

    const hash = UtilCriptografia.sha256(rawRefreshToken);
    const tokenRecord = await this.repository.buscarTokenRefresco(hash);

    // Condición: !tokenRecord.
    if (!tokenRecord) {
      throw new ErrorDominio('REFRESH_INVALIDO', 401, 'Token de actualización no reconocido.');
    }

    // Detección de reuso de token revocado (NFR-SEG-02 / Ataque de repetición)
    if (tokenRecord.revokedAt) {
      await this.repository.revocarTodosTokensRefresco(tokenRecord.userId);
      throw new ErrorDominio(
        'REFRESH_INVALIDO',
        401,
        'Se detectó un intento de reutilización de sesión. Todas las sesiones activas han sido invalidadas por seguridad.'
      );
    }

    const now = new Date();
    // Condición: tokenRecord.expiresAt < now.
    if (tokenRecord.expiresAt < now) {
      throw new ErrorDominio('REFRESH_INVALIDO', 401, 'El token de actualización ha expirado.');
    }

    const user = await this.repository.buscarUsuarioPorId(tokenRecord.userId);
    // Condición: !user || user.status !== 'ACTIVO'.
    if (!user || user.status !== 'ACTIVO') {
      throw new ErrorDominio('USUARIO_INACTIVO', 403, 'El usuario no está activo.');
    }

    // Rotación: revocar el actual y crear uno nuevo en la misma operación
    await this.repository.revocarTokenRefresco(hash);

    const newTokens = UtilCriptografia.generateRefreshToken();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await this.repository.crearTokenRefresco(user.id, newTokens.hash, expiresAt);

    const accessToken = UtilCriptografia.signJwt({
      sub: user.id,
      role: user.role,
      clientId: user.clientId,
      technicianId: user.technicianId ?? null,
    });

    return {
      accessToken,
      refreshToken: newTokens.raw,
      expiresIn: 900,
    };
  }

  /**
   * Cierra sesion en auth.service.
   * @param rawRefreshToken - Valor de rawRefreshToken.
   */
  public async cerrarSesion(rawRefreshToken?: string): Promise<void> {
    // Condición: rawRefreshToken && rawRefreshToken.trim().length > 0.
    if (rawRefreshToken && rawRefreshToken.trim().length > 0) {
      const hash = UtilCriptografia.sha256(rawRefreshToken);
      await this.repository.revocarTokenRefresco(hash);
    }
  }

  /**
   * Obtiene perfil en auth.service.
   * @param userId - Valor de userId.
   */
  public async obtenerPerfil(userId: string): Promise<RegistroUsuarioAutenticado> {
    const user = await this.repository.buscarUsuarioPorId(userId);
    // Condición: !user.
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    return user;
  }

  /**
   * Actualiza perfil en auth.service.
   * @param userId - Valor de userId.
   * @param input - Valor de input.
   */
  public async actualizarPerfil(userId: string, input: ActualizarPerfilDto): Promise<RegistroUsuarioAutenticado> {
    const user = await this.repository.buscarUsuarioPorId(userId);
    // Condición: !user.
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    // Condición: user.status !== 'ACTIVO'.
    if (user.status !== 'ACTIVO') {
      throw new ErrorDominio('USUARIO_INACTIVO', 403, 'El usuario no está activo.');
    }
    return this.repository.actualizarPerfil(userId, input);
  }

  /**
   * Realiza la operación contraseña en auth.service.
   * @param userId - Valor de userId.
   * @param currentPassword - Valor de currentPassword.
   * @param newPassword - Valor de newPassword.
   */
  public async cambiarContrasena(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.repository.buscarUsuarioPorId(userId);
    // Condición: !user.
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    // Condición: user.status !== 'ACTIVO'.
    if (user.status !== 'ACTIVO') {
      throw new ErrorDominio('USUARIO_INACTIVO', 403, 'El usuario no está activo.');
    }

    const isValid = await UtilCriptografia.verifyPassword(currentPassword, user.passwordHash);
    // Condición: !isValid.
    if (!isValid) {
      throw new ErrorDominio('CREDENCIALES_INVALIDAS', 401, 'La contraseña actual no es válida.');
    }

    const passwordHash = await UtilCriptografia.hashPassword(newPassword);
    await this.repository.actualizarContrasena(userId, passwordHash);
    await this.repository.revocarTodosTokensRefresco(userId);
  }

  /**
   * Realiza la operación contraseña en auth.service.
   * @param email - Valor de email.
   */
  public async olvidarContrasena(email: string): Promise<void> {
    const user = await this.repository.buscarUsuarioPorCorreo(email.trim().toLowerCase());
    // Condición: !user || user.status !== 'ACTIVO'.
    if (!user || user.status !== 'ACTIVO') {
      return;
    }

    const { raw, hash } = UtilCriptografia.generateRefreshToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await this.repository.crearTokenRestablecimiento(user.id, hash, expiresAt);

    // Condición: this.alSolicitarRestablecimiento.
    if (this.alSolicitarRestablecimiento) {
      // Bloque con manejo controlado de errores.
      try {
        await this.alSolicitarRestablecimiento(user.email, raw);
      } catch {
        // El envío de correo no debe revelar si el correo existe ni romper la respuesta 202.
      }
    }
  }

  /**
   * Realiza la operación contraseña en auth.service.
   * @param rawToken - Valor de rawToken.
   * @param newPassword - Valor de newPassword.
   */
  public async restablecerContrasena(rawToken: string, newPassword: string): Promise<void> {
    const hash = UtilCriptografia.sha256(rawToken);
    const record = await this.repository.buscarTokenRestablecimiento(hash);
    // Condición: !record || record.usedAt || record.expiresAt.getTime() <= Date.now().
    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      throw new ErrorDominio('TOKEN_INVALIDO', 400, 'El token de recuperación no es válido o expiró.');
    }

    const user = await this.repository.buscarUsuarioPorId(record.userId);
    // Condición: !user || user.status !== 'ACTIVO'.
    if (!user || user.status !== 'ACTIVO') {
      throw new ErrorDominio('USUARIO_INACTIVO', 403, 'El usuario no está activo.');
    }

    const passwordHash = await UtilCriptografia.hashPassword(newPassword);
    await this.repository.actualizarContrasena(user.id, passwordHash);
    await this.repository.marcarTokenRestablecimientoUsado(record.id);
    await this.repository.revocarTodosTokensRefresco(user.id);
  }
}
