/**
 * apps/api/src/modules/clients/clients.repository.ts
 * implementa el módulo clients (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  FiltroListaClientes,
  CrearEquipoDto,
  CrearClienteDto,
  CrearSedeDto,
  ActualizarEquipoDto,
  ActualizarClienteDto,
  ActualizarSedeDto,
} from '@servigest/shared';
import type {
  RegistroEquipo,
  ResultadoListaClientes,
  RegistroCliente,
  RegistroSedeCliente,
  IRepositorioClientes,
} from './clients.service.ts';

/**
 * Define el tipo ClientePrismaSimilar para clients.repository.
 */
type ClientePrismaSimilar = Pick<
  PrismaClient,
  'client' | 'clientSite' | 'asset' | 'serviceRequest'
>;

/**
 * Constante ACTIVE_STATUSES de configuración de clients.repository.
 */
/**
 * Constante ACTIVE_STATUSES de configuración de clients.repository.
 */
const ACTIVE_STATUSES = ['CERRADA', 'CANCELADA'];

/**
 * Convierte cliente en clients.repository.
 * @param client - Valor de client.
 */
function mapearCliente(client: {
  id: string;
  ruc: string;
  businessName: string;
  tradeName: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): RegistroCliente {
  return {
    id: client.id,
    ruc: client.ruc,
    businessName: client.businessName,
    tradeName: client.tradeName,
    email: client.email,
    phone: client.phone,
    address: client.address,
    status: client.status === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO',
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  };
}

/**
 * Convierte sede en clients.repository.
 * @param site - Valor de site.
 */
function mapearSede(site: {
  id: string;
  clientId: string;
  name: string;
  address: string;
  city: string;
  contactName: string | null;
  contactPhone: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): RegistroSedeCliente {
  return {
    id: site.id,
    clientId: site.clientId,
    name: site.name,
    address: site.address,
    city: site.city,
    contactName: site.contactName,
    contactPhone: site.contactPhone,
    status: site.status === 'ACTIVA' ? 'ACTIVA' : 'INACTIVA',
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}

/**
 * Convierte equipo en clients.repository.
 * @param asset - Valor de asset.
 */
function mapearEquipo(asset: {
  id: string;
  siteId: string;
  code: string;
  name: string;
  assetType: string | null;
  serialNumber: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): RegistroEquipo {
  return {
    id: asset.id,
    siteId: asset.siteId,
    code: asset.code,
    name: asset.name,
    assetType: asset.assetType,
    serialNumber: asset.serialNumber,
    status: asset.status === 'OPERATIVO' ? 'OPERATIVO' : 'FUERA_SERVICIO',
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

/**
 * Representa clientes prisma del módulo clients.repository.
 */
export class RepositorioClientesPrisma implements IRepositorioClientes {
  constructor(private readonly client: ClientePrismaSimilar) {}

  /**
   * Lista clientes en clients.repository.
   * @param filter - Valor de filter.
   */
  public async listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes> {
    const where: Prisma.ClientWhereInput = {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.search
        ? {
            OR: [
              { ruc: { contains: filter.search } },
              { businessName: { contains: filter.search, mode: 'insensitive' } },
              { tradeName: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.client.client.findMany({
        where,
        orderBy: { businessName: 'asc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.client.client.count({ where }),
    ]);

    return { items: rows.map(mapearCliente), total };
  }

  /**
   * Busca cliente por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarClientePorId(id: string): Promise<RegistroCliente | null> {
    const client = await this.client.client.findUnique({ where: { id } });
    return client ? mapearCliente(client) : null;
  }

  /**
   * Busca cliente por ruc en clients.repository.
   * @param ruc - Valor de ruc.
   */
  public async buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null> {
    const client = await this.client.client.findUnique({ where: { ruc } });
    return client ? mapearCliente(client) : null;
  }

  /**
   * Crea cliente en clients.repository.
   * @param input - Valor de input.
   */
  public async crearCliente(input: CrearClienteDto): Promise<RegistroCliente> {
    const client = await this.client.client.create({
      data: {
        ruc: input.ruc,
        businessName: input.businessName,
        tradeName: input.tradeName ?? null,
        email: input.email,
        phone: input.phone ?? null,
        address: input.address ?? null,
      },
    });
    return mapearCliente(client);
  }

  /**
   * Actualiza cliente en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente> {
    const client = await this.client.client.update({
      where: { id },
      data: {
        ...(input.ruc !== undefined ? { ruc: input.ruc } : {}),
        ...(input.businessName !== undefined ? { businessName: input.businessName } : {}),
        ...(input.tradeName !== undefined ? { tradeName: input.tradeName } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });
    return mapearCliente(client);
  }

  /**
   * Indica si solicitudes activas cliente en clients.repository.
   * @param clientId - Valor de clientId.
   */
  public async tieneSolicitudesActivasCliente(clientId: string): Promise<boolean> {
    const count = await this.client.serviceRequest.count({
      where: { clientId, status: { code: { notIn: ACTIVE_STATUSES } } },
    });
    return count > 0;
  }

  /**
   * Indica si solicitudes activas sede en clients.repository.
   * @param siteId - Valor de siteId.
   */
  public async tieneSolicitudesActivasSede(siteId: string): Promise<boolean> {
    const count = await this.client.serviceRequest.count({
      where: { siteId, status: { code: { notIn: ACTIVE_STATUSES } } },
    });
    return count > 0;
  }

  /**
   * Lista sedes en clients.repository.
   * @param clientId - Valor de clientId.
   */
  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    const rows = await this.client.clientSite.findMany({
      where: { clientId },
      orderBy: { name: 'asc' },
    });
    return rows.map(mapearSede);
  }

  /**
   * Busca sede por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarSedePorId(id: string): Promise<RegistroSedeCliente | null> {
    const site = await this.client.clientSite.findUnique({ where: { id } });
    return site ? mapearSede(site) : null;
  }

  /**
   * Busca sede por nombre en clients.repository.
   * @param clientId - Valor de clientId.
   * @param name - Valor de name.
   */
  public async buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null> {
    const site = await this.client.clientSite.findFirst({
      where: { clientId, name: { equals: name, mode: 'insensitive' } },
    });
    return site ? mapearSede(site) : null;
  }

  /**
   * Crea sede en clients.repository.
   * @param clientId - Valor de clientId.
   * @param input - Valor de input.
   */
  public async crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente> {
    const site = await this.client.clientSite.create({
      data: {
        clientId,
        name: input.name,
        address: input.address,
        city: input.city,
        contactName: input.contactName ?? null,
        contactPhone: input.contactPhone ?? null,
      },
    });
    return mapearSede(site);
  }

  /**
   * Actualiza sede en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente> {
    const site = await this.client.clientSite.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.contactName !== undefined ? { contactName: input.contactName } : {}),
        ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });
    return mapearSede(site);
  }

  /**
   * Lista equipos en clients.repository.
   * @param siteId - Valor de siteId.
   */
  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    const rows = await this.client.asset.findMany({
      where: { siteId },
      orderBy: { code: 'asc' },
    });
    return rows.map(mapearEquipo);
  }

  /**
   * Busca equipo por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarEquipoPorId(id: string): Promise<RegistroEquipo | null> {
    const asset = await this.client.asset.findUnique({ where: { id } });
    return asset ? mapearEquipo(asset) : null;
  }

  /**
   * Busca equipo por codigo en clients.repository.
   * @param siteId - Valor de siteId.
   * @param code - Valor de code.
   */
  public async buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null> {
    const asset = await this.client.asset.findFirst({
      where: { siteId, code: { equals: code, mode: 'insensitive' } },
    });
    return asset ? mapearEquipo(asset) : null;
  }

  /**
   * Crea equipo en clients.repository.
   * @param siteId - Valor de siteId.
   * @param input - Valor de input.
   */
  public async crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo> {
    const asset = await this.client.asset.create({
      data: {
        siteId,
        code: input.code,
        name: input.name,
        assetType: input.assetType ?? null,
        serialNumber: input.serialNumber ?? null,
      },
    });
    return mapearEquipo(asset);
  }

  /**
   * Actualiza equipo en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo> {
    const asset = await this.client.asset.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.assetType !== undefined ? { assetType: input.assetType } : {}),
        ...(input.serialNumber !== undefined ? { serialNumber: input.serialNumber } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });
    return mapearEquipo(asset);
  }
}

/**
 * Representa clientes memoria del módulo clients.repository.
 */
export class RepositorioClientesMemoria implements IRepositorioClientes {
  public readonly activeClientRequests = new Set<string>();
  public readonly activeSiteRequests = new Set<string>();

  private clients = new Map<string, RegistroCliente>();
  private sites = new Map<string, RegistroSedeCliente>();
  private assets = new Map<string, RegistroEquipo>();

  constructor(
    initial: {
      clients?: RegistroCliente[];
      sites?: RegistroSedeCliente[];
      assets?: RegistroEquipo[];
    } = {}
  ) {
    // Bucle: for (const client of initial.clients ?? []) this.clients.set(client.id, { ...client });.
    for (const client of initial.clients ?? []) this.clients.set(client.id, { ...client });
    // Bucle: for (const site of initial.sites ?? []) this.sites.set(site.id, { ...site });.
    for (const site of initial.sites ?? []) this.sites.set(site.id, { ...site });
    // Bucle: for (const asset of initial.assets ?? []) this.assets.set(asset.id, { ...asset });.
    for (const asset of initial.assets ?? []) this.assets.set(asset.id, { ...asset });
  }

  /**
   * Lista clientes en clients.repository.
   * @param filter - Valor de filter.
   */
  public async listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes> {
    const search = filter.search?.toLowerCase();
    const rows = Array.from(this.clients.values())
      .filter((client) => !filter.status || client.status === filter.status)
      .filter(
        (client) =>
          !search ||
          client.ruc.includes(search) ||
          client.businessName.toLowerCase().includes(search) ||
          (client.tradeName ?? '').toLowerCase().includes(search)
      )
      .sort((a, b) => a.businessName.localeCompare(b.businessName));

    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: rows.slice(start, start + filter.pageSize).map((client) => ({ ...client })),
      total: rows.length,
    };
  }

  /**
   * Busca cliente por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarClientePorId(id: string): Promise<RegistroCliente | null> {
    const client = this.clients.get(id);
    return client ? { ...client } : null;
  }

  /**
   * Busca cliente por ruc en clients.repository.
   * @param ruc - Valor de ruc.
   */
  public async buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null> {
    // Bucle: for (const client of this.clients.values()) { .
    for (const client of this.clients.values()) {
      // Condición: client.ruc === ruc.
      if (client.ruc === ruc) return { ...client };
    }
    return null;
  }

  /**
   * Crea cliente en clients.repository.
   * @param input - Valor de input.
   */
  public async crearCliente(input: CrearClienteDto): Promise<RegistroCliente> {
    const now = new Date();
    const client: RegistroCliente = {
      id: `cli-${now.getTime()}-${Math.random().toString(36).substring(2, 7)}`,
      ruc: input.ruc,
      businessName: input.businessName,
      tradeName: input.tradeName ?? null,
      email: input.email,
      phone: input.phone ?? null,
      address: input.address ?? null,
      status: 'ACTIVO',
      createdAt: now,
      updatedAt: now,
    };
    this.clients.set(client.id, client);
    return { ...client };
  }

  /**
   * Actualiza cliente en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente> {
    const client = this.clients.get(id);
    // Condición: !client.
    if (!client) throw new Error('CLIENTE_NO_ENCONTRADO');
    Object.assign(client, input, { updatedAt: new Date() });
    return { ...client };
  }

  /**
   * Indica si solicitudes activas cliente en clients.repository.
   * @param clientId - Valor de clientId.
   */
  public async tieneSolicitudesActivasCliente(clientId: string): Promise<boolean> {
    return this.activeClientRequests.has(clientId);
  }

  /**
   * Indica si solicitudes activas sede en clients.repository.
   * @param siteId - Valor de siteId.
   */
  public async tieneSolicitudesActivasSede(siteId: string): Promise<boolean> {
    return this.activeSiteRequests.has(siteId);
  }

  /**
   * Lista sedes en clients.repository.
   * @param clientId - Valor de clientId.
   */
  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    return Array.from(this.sites.values())
      .filter((site) => site.clientId === clientId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((site) => ({ ...site }));
  }

  /**
   * Busca sede por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarSedePorId(id: string): Promise<RegistroSedeCliente | null> {
    const site = this.sites.get(id);
    return site ? { ...site } : null;
  }

  /**
   * Busca sede por nombre en clients.repository.
   * @param clientId - Valor de clientId.
   * @param name - Valor de name.
   */
  public async buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null> {
    // Bucle: for (const site of this.sites.values()) { .
    for (const site of this.sites.values()) {
      // Condición: site.clientId === clientId && site.name.toLowerCase() === name.toLowerCase().
      if (site.clientId === clientId && site.name.toLowerCase() === name.toLowerCase()) {
        return { ...site };
      }
    }
    return null;
  }

  /**
   * Crea sede en clients.repository.
   * @param clientId - Valor de clientId.
   * @param input - Valor de input.
   */
  public async crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente> {
    const now = new Date();
    const site: RegistroSedeCliente = {
      id: `site-${now.getTime()}-${Math.random().toString(36).substring(2, 7)}`,
      clientId,
      name: input.name,
      address: input.address,
      city: input.city,
      contactName: input.contactName ?? null,
      contactPhone: input.contactPhone ?? null,
      status: 'ACTIVA',
      createdAt: now,
      updatedAt: now,
    };
    this.sites.set(site.id, site);
    return { ...site };
  }

  /**
   * Actualiza sede en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente> {
    const site = this.sites.get(id);
    // Condición: !site.
    if (!site) throw new Error('SEDE_NO_ENCONTRADA');
    Object.assign(site, input, { updatedAt: new Date() });
    return { ...site };
  }

  /**
   * Lista equipos en clients.repository.
   * @param siteId - Valor de siteId.
   */
  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    return Array.from(this.assets.values())
      .filter((asset) => asset.siteId === siteId)
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((asset) => ({ ...asset }));
  }

  /**
   * Busca equipo por id en clients.repository.
   * @param id - Valor de id.
   */
  public async buscarEquipoPorId(id: string): Promise<RegistroEquipo | null> {
    const asset = this.assets.get(id);
    return asset ? { ...asset } : null;
  }

  /**
   * Busca equipo por codigo en clients.repository.
   * @param siteId - Valor de siteId.
   * @param code - Valor de code.
   */
  public async buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null> {
    // Bucle: for (const asset of this.assets.values()) { .
    for (const asset of this.assets.values()) {
      // Condición: asset.siteId === siteId && asset.code.toLowerCase() === code.toLowerCase().
      if (asset.siteId === siteId && asset.code.toLowerCase() === code.toLowerCase()) {
        return { ...asset };
      }
    }
    return null;
  }

  /**
   * Crea equipo en clients.repository.
   * @param siteId - Valor de siteId.
   * @param input - Valor de input.
   */
  public async crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo> {
    const now = new Date();
    const asset: RegistroEquipo = {
      id: `asset-${now.getTime()}-${Math.random().toString(36).substring(2, 7)}`,
      siteId,
      code: input.code,
      name: input.name,
      assetType: input.assetType ?? null,
      serialNumber: input.serialNumber ?? null,
      status: 'OPERATIVO',
      createdAt: now,
      updatedAt: now,
    };
    this.assets.set(asset.id, asset);
    return { ...asset };
  }

  /**
   * Actualiza equipo en clients.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo> {
    const asset = this.assets.get(id);
    // Condición: !asset.
    if (!asset) throw new Error('EQUIPO_NO_ENCONTRADO');
    Object.assign(asset, input, { updatedAt: new Date() });
    return { ...asset };
  }
}
