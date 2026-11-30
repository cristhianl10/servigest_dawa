import { Request, Response, NextFunction } from 'express';
import { esquemaCrearUsuario, esquemaActualizarUsuario, esquemaFiltroListaUsuarios } from '@servigest/shared';
import type { RegistroUsuario } from './users.service.ts';
import { ServicioUsuarios } from './users.service.ts';

/**
 * Representa usuarios del módulo users.controller.
 */
export class ControladorUsuarios {
  constructor(private readonly usersService: ServicioUsuarios) {}

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter = esquemaFiltroListaUsuarios.parse(req.query);
      const result = await this.usersService.listar(filter);
      const totalPages = Math.ceil(result.total / filter.pageSize);

      res.status(200).json({
        data: result.items.map(this.aSalida),
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total: result.total,
          totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.usersService.obtenerPorId(req.params.id);
      res.status(200).json({ data: this.aSalida(user) });
    } catch (err) {
      next(err);
    }
  };

  public crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = esquemaCrearUsuario.parse(req.body);
      const user = await this.usersService.crear(input);
      res.status(201).location(`/api/usuarios/${user.id}`).json({ data: this.aSalida(user) });
    } catch (err) {
      next(err);
    }
  };

  public actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = esquemaActualizarUsuario.parse(req.body);
      const user = await this.usersService.actualizar(req.params.id, input);
      res.status(200).json({ data: this.aSalida(user) });
    } catch (err) {
      next(err);
    }
  };

  public desactivar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.usersService.desactivar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public roles = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json({ data: this.usersService.listarRoles() });
    } catch (err) {
      next(err);
    }
  };

  /**
   * Realiza la operación salida en users.controller.
   * @param user - Valor de user.
   */
  private aSalida(user: RegistroUsuario) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone ?? null,
      role: user.role,
      clientId: user.clientId,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      lastLoginAt: user.lastLoginAt ?? null,
      createdAt: user.createdAt,
    };
  }
}
