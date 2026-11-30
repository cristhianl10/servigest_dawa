/**
 * apps/api/src/modules/clients/clients.controller.ts
 * implementa el módulo clients (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import {
  esquemaFiltroListaClientes,
  esquemaCrearEquipo,
  esquemaCrearCliente,
  esquemaCrearSede,
  esquemaActualizarEquipo,
  esquemaActualizarCliente,
  esquemaActualizarSede,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import type { RegistroEquipo, RegistroCliente, RegistroSedeCliente } from './clients.service.ts';
import { ServicioClientes } from './clients.service.ts';

/**
 * Realiza la operación cliente en clients.controller.
 * @param client - Valor de client.
 */
function aCliente(client: RegistroCliente) {
  return {
    id: client.id,
    ruc: client.ruc,
    businessName: client.businessName,
    tradeName: client.tradeName,
    email: client.email,
    phone: client.phone,
    address: client.address,
    status: client.status,
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  };
}

/**
 * Realiza la operación sede en clients.controller.
 * @param site - Valor de site.
 */
function aSede(site: RegistroSedeCliente) {
  return {
    id: site.id,
    clientId: site.clientId,
    name: site.name,
    address: site.address,
    city: site.city,
    contactName: site.contactName,
    contactPhone: site.contactPhone,
    status: site.status,
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}

/**
 * Realiza la operación equipo en clients.controller.
 * @param asset - Valor de asset.
 */
function aEquipo(asset: RegistroEquipo) {
  return {
    id: asset.id,
    siteId: asset.siteId,
    code: asset.code,
    name: asset.name,
    assetType: asset.assetType,
    serialNumber: asset.serialNumber,
    status: asset.status,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

/**
 * Representa clientes del módulo clients.controller.
 */
export class ControladorClientes {
  constructor(private readonly service: ServicioClientes) {}

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const filter = esquemaFiltroListaClientes.parse(req.query);
      const result = await this.service.listarClientes(filter);
      res.status(200).json({
        data: result.items.map(aCliente),
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total: result.total,
          totalPages: Math.ceil(result.total / filter.pageSize),
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      this.assertClientAccess(res, req.params.id);
      const client = await this.service.obtenerCliente(req.params.id);
      const sites = await this.service.listarSedes(client.id);
      res.status(200).json({ data: { ...aCliente(client), sites: sites.map(aSede) } });
    } catch (err) {
      next(err);
    }
  };

  public crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearCliente.parse(req.body);
      const client = await this.service.crearCliente(input);
      res.status(201).location(`/api/clientes/${client.id}`).json({ data: aCliente(client) });
    } catch (err) {
      next(err);
    }
  };

  public actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaActualizarCliente.parse(req.body);
      const client = await this.service.actualizarCliente(req.params.id, input);
      res.status(200).json({ data: aCliente(client) });
    } catch (err) {
      next(err);
    }
  };

  public desactivar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      await this.service.desactivarCliente(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public listarSedes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      this.assertClientAccess(res, req.params.id);
      const sites = await this.service.listarSedes(req.params.id);
      res.status(200).json({ data: sites.map(aSede) });
    } catch (err) {
      next(err);
    }
  };

  public crearSede = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearSede.parse(req.body);
      const site = await this.service.crearSede(req.params.id, input);
      res.status(201).location(`/api/sedes/${site.id}`).json({ data: aSede(site) });
    } catch (err) {
      next(err);
    }
  };

  public actualizarSede = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaActualizarSede.parse(req.body);
      const site = await this.service.actualizarSede(req.params.id, input);
      res.status(200).json({ data: aSede(site) });
    } catch (err) {
      next(err);
    }
  };

  public desactivarSede = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      await this.service.desactivarSede(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public listarEquipos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const site = await this.service.obtenerSede(req.params.id);
      this.assertClientAccess(res, site.clientId);
      const assets = await this.service.listarEquipos(req.params.id);
      res.status(200).json({ data: assets.map(aEquipo) });
    } catch (err) {
      next(err);
    }
  };

  public crearEquipo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearEquipo.parse(req.body);
      const asset = await this.service.crearEquipo(req.params.id, input);
      res.status(201).location(`/api/equipos/${asset.id}`).json({ data: aEquipo(asset) });
    } catch (err) {
      next(err);
    }
  };

  public actualizarEquipo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaActualizarEquipo.parse(req.body);
      const asset = await this.service.actualizarEquipo(req.params.id, input);
      res.status(200).json({ data: aEquipo(asset) });
    } catch (err) {
      next(err);
    }
  };

  /**
   * Realiza la operación client access en clients.controller.
   * @param res - Valor de res.
   * @param clientId - Valor de clientId.
   */
  private assertClientAccess(res: Response, clientId: string): void {
    const user = res.locals.user;
    // Condición: user?.role === 'CLIENTE' && user.clientId !== clientId.
    if (user?.role === 'CLIENTE' && user.clientId !== clientId) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Cliente no encontrado.');
    }
  }
}
