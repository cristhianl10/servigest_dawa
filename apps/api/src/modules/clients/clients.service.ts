/**
 * apps/api/src/modules/clients/clients.service.ts
 * implementa el módulo clients (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type {
  FiltroListaClientes,
  CrearEquipoDto,
  CrearClienteDto,
  CrearSedeDto,
  ActualizarEquipoDto,
  ActualizarClienteDto,
  ActualizarSedeDto,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

/**
 * Describe la estructura de cliente usada en clients.service.
 */
export interface RegistroCliente {
  id: string;
  ruc: string;
  businessName: string;
  tradeName: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  status: 'ACTIVO' | 'INACTIVO';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Describe la estructura de sede cliente usada en clients.service.
 */
export interface RegistroSedeCliente {
  id: string;
  clientId: string;
  name: string;
  address: string;
  city: string;
  contactName: string | null;
  contactPhone: string | null;
  status: 'ACTIVA' | 'INACTIVA';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Describe la estructura de equipo usada en clients.service.
 */
export interface RegistroEquipo {
  id: string;
  siteId: string;
  code: string;
  name: string;
  assetType: string | null;
  serialNumber: string | null;
  status: 'OPERATIVO' | 'FUERA_SERVICIO';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Describe la estructura de lista clientes usada en clients.service.
 */
export interface ResultadoListaClientes {
  items: RegistroCliente[];
  total: number;
}

/**
 * Describe la estructura de repositorio clientes usada en clients.service.
 */
export interface IRepositorioClientes {
  /**
   * Lista clientes en clients.service.
   * @param filter - Valor de filter.
   */
  listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes>;
  /**
   * Busca cliente por id en clients.service.
   * @param id - Valor de id.
   */
  buscarClientePorId(id: string): Promise<RegistroCliente | null>;
  /**
   * Busca cliente por ruc en clients.service.
   * @param ruc - Valor de ruc.
   */
  buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null>;
  /**
   * Crea cliente en clients.service.
   * @param input - Valor de input.
   */
  crearCliente(input: CrearClienteDto): Promise<RegistroCliente>;
  /**
   * Actualiza cliente en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente>;
  /**
   * Indica si solicitudes activas cliente en clients.service.
   * @param clientId - Valor de clientId.
   */
  tieneSolicitudesActivasCliente(clientId: string): Promise<boolean>;
  /**
   * Indica si solicitudes activas sede en clients.service.
   * @param siteId - Valor de siteId.
   */
  tieneSolicitudesActivasSede(siteId: string): Promise<boolean>;

  /**
   * Lista sedes en clients.service.
   * @param clientId - Valor de clientId.
   */
  listarSedes(clientId: string): Promise<RegistroSedeCliente[]>;
  /**
   * Busca sede por id en clients.service.
   * @param id - Valor de id.
   */
  buscarSedePorId(id: string): Promise<RegistroSedeCliente | null>;
  /**
   * Busca sede por nombre en clients.service.
   * @param clientId - Valor de clientId.
   * @param name - Valor de name.
   */
  buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null>;
  /**
   * Crea sede en clients.service.
   * @param clientId - Valor de clientId.
   * @param input - Valor de input.
   */
  crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente>;
  /**
   * Actualiza sede en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente>;

  /**
   * Lista equipos en clients.service.
   * @param siteId - Valor de siteId.
   */
  listarEquipos(siteId: string): Promise<RegistroEquipo[]>;
  /**
   * Busca equipo por id en clients.service.
   * @param id - Valor de id.
   */
  buscarEquipoPorId(id: string): Promise<RegistroEquipo | null>;
  /**
   * Busca equipo por codigo en clients.service.
   * @param siteId - Valor de siteId.
   * @param code - Valor de code.
   */
  buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null>;
  /**
   * Crea equipo en clients.service.
   * @param siteId - Valor de siteId.
   * @param input - Valor de input.
   */
  crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo>;
  /**
   * Actualiza equipo en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo>;
}

/**
 * Representa clientes del módulo clients.service.
 */
export class ServicioClientes {
  constructor(private readonly repository: IRepositorioClientes) {}

  /**
   * Lista clientes en clients.service.
   * @param filter - Valor de filter.
   */
  public async listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes> {
    return this.repository.listarClientes(filter);
  }

  /**
   * Obtiene cliente en clients.service.
   * @param id - Valor de id.
   */
  public async obtenerCliente(id: string): Promise<RegistroCliente> {
    const client = await this.repository.buscarClientePorId(id);
    // Condición: !client.
    if (!client) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Cliente no encontrado.');
    }
    return client;
  }

  /**
   * Crea cliente en clients.service.
   * @param input - Valor de input.
   */
  public async crearCliente(input: CrearClienteDto): Promise<RegistroCliente> {
    const existing = await this.repository.buscarClientePorRuc(input.ruc);
    // Condición: existing.
    if (existing) {
      throw new ErrorDominio('CLIENTE_DUPLICADO', 409, 'El RUC ya se encuentra registrado.');
    }
    return this.repository.crearCliente({
      ...input,
      email: input.email.trim().toLowerCase(),
      businessName: input.businessName.trim(),
    });
  }

  /**
   * Actualiza cliente en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente> {
    await this.obtenerCliente(id);

    // Condición: input.ruc.
    if (input.ruc) {
      const existing = await this.repository.buscarClientePorRuc(input.ruc);
      // Condición: existing && existing.id !== id.
      if (existing && existing.id !== id) {
        throw new ErrorDominio('CLIENTE_DUPLICADO', 409, 'El RUC ya se encuentra registrado.');
      }
    }

    return this.repository.actualizarCliente(id, {
      ...input,
      ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
      ...(input.businessName !== undefined ? { businessName: input.businessName.trim() } : {}),
    });
  }

  /**
   * Desactiva cliente en clients.service.
   * @param id - Valor de id.
   */
  public async desactivarCliente(id: string): Promise<void> {
    const client = await this.obtenerCliente(id);
    // Condición: client.status === 'INACTIVO'.
    if (client.status === 'INACTIVO') return;

    // Condición: await this.repository.tieneSolicitudesActivasCliente(id).
    if (await this.repository.tieneSolicitudesActivasCliente(id)) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'El cliente tiene solicitudes activas y no puede darse de baja.'
      );
    }

    await this.repository.actualizarCliente(id, { status: 'INACTIVO' });
  }

  /**
   * Lista sedes en clients.service.
   * @param clientId - Valor de clientId.
   */
  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    await this.obtenerCliente(clientId);
    return this.repository.listarSedes(clientId);
  }


  /**
   * Crea sede en clients.service.
   * @param clientId - Valor de clientId.
   * @param input - Valor de input.
   */
  public async crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente> {
    await this.obtenerCliente(clientId);

    const duplicated = await this.repository.buscarSedePorNombre(clientId, input.name.trim());
    // Condición: duplicated.
    if (duplicated) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'Ya existe una sede con ese nombre para el cliente.'
      );
    }

    return this.repository.crearSede(clientId, { ...input, name: input.name.trim() });
  }

  /**
   * Actualiza sede en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente> {
    const site = await this.repository.buscarSedePorId(id);
    // Condición: !site.
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }

    // Condición: input.name.
    if (input.name) {
      const duplicated = await this.repository.buscarSedePorNombre(site.clientId, input.name.trim());
      // Condición: duplicated && duplicated.id !== id.
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio(
          'ENTIDAD_EN_USO',
          409,
          'Ya existe una sede con ese nombre para el cliente.'
        );
      }
    }

    return this.repository.actualizarSede(id, {
      ...input,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    });
  }

  /**
   * Desactiva sede en clients.service.
   * @param id - Valor de id.
   */
  public async desactivarSede(id: string): Promise<void> {
    const site = await this.repository.buscarSedePorId(id);
    // Condición: !site.
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }
    // Condición: site.status === 'INACTIVA'.
    if (site.status === 'INACTIVA') return;

    // Condición: await this.repository.tieneSolicitudesActivasSede(id).
    if (await this.repository.tieneSolicitudesActivasSede(id)) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'La sede tiene solicitudes activas y no puede darse de baja.'
      );
    }

    await this.repository.actualizarSede(id, { status: 'INACTIVA' });
  }

  /**
   * Lista equipos en clients.service.
   * @param siteId - Valor de siteId.
   */
  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    await this.obtenerSede(siteId);
    return this.repository.listarEquipos(siteId);
  }

  /**
   * Crea equipo en clients.service.
   * @param siteId - Valor de siteId.
   * @param input - Valor de input.
   */
  public async crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo> {
    await this.obtenerSede(siteId);

    const duplicated = await this.repository.buscarEquipoPorCodigo(siteId, input.code.trim());
    // Condición: duplicated.
    if (duplicated) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'Ya existe un equipo con ese código en la sede.'
      );
    }

    return this.repository.crearEquipo(siteId, {
      ...input,
      code: input.code.trim(),
      name: input.name.trim(),
    });
  }

  /**
   * Actualiza equipo en clients.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo> {
    const asset = await this.repository.buscarEquipoPorId(id);
    // Condición: !asset.
    if (!asset) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Equipo no encontrado.');
    }

    // Condición: input.code.
    if (input.code) {
      const duplicated = await this.repository.buscarEquipoPorCodigo(asset.siteId, input.code.trim());
      // Condición: duplicated && duplicated.id !== id.
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio(
          'ENTIDAD_EN_USO',
          409,
          'Ya existe un equipo con ese código en la sede.'
        );
      }
    }

    return this.repository.actualizarEquipo(id, {
      ...input,
      ...(input.code !== undefined ? { code: input.code.trim() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    });
  }

  /**
   * Obtiene sede en clients.service.
   * @param id - Valor de id.
   */
  public async obtenerSede(id: string): Promise<RegistroSedeCliente> {
    const site = await this.repository.buscarSedePorId(id);
    // Condición: !site.
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }
    return site;
  }
}
