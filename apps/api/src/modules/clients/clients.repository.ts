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

type ClientePrismaSimilar = Pick<
  PrismaClient,
  'client' | 'clientSite' | 'asset' | 'serviceRequest'
>;

const ACTIVE_STATUSES = ['CERRADA', 'CANCELADA'];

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

export class RepositorioClientesPrisma implements IRepositorioClientes {
  constructor(private readonly client: ClientePrismaSimilar) {}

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

  public async buscarClientePorId(id: string): Promise<RegistroCliente | null> {
    const client = await this.client.client.findUnique({ where: { id } });
    return client ? mapearCliente(client) : null;
  }

  public async buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null> {
    const client = await this.client.client.findUnique({ where: { ruc } });
    return client ? mapearCliente(client) : null;
  }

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

  public async tieneSolicitudesActivasCliente(clientId: string): Promise<boolean> {
    const count = await this.client.serviceRequest.count({
      where: { clientId, status: { code: { notIn: ACTIVE_STATUSES } } },
    });
    return count > 0;
  }

  public async tieneSolicitudesActivasSede(siteId: string): Promise<boolean> {
    const count = await this.client.serviceRequest.count({
      where: { siteId, status: { code: { notIn: ACTIVE_STATUSES } } },
    });
    return count > 0;
  }

  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    const rows = await this.client.clientSite.findMany({
      where: { clientId },
      orderBy: { name: 'asc' },
    });
    return rows.map(mapearSede);
  }

  public async buscarSedePorId(id: string): Promise<RegistroSedeCliente | null> {
    const site = await this.client.clientSite.findUnique({ where: { id } });
    return site ? mapearSede(site) : null;
  }

  public async buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null> {
    const site = await this.client.clientSite.findFirst({
      where: { clientId, name: { equals: name, mode: 'insensitive' } },
    });
    return site ? mapearSede(site) : null;
  }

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

  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    const rows = await this.client.asset.findMany({
      where: { siteId },
      orderBy: { code: 'asc' },
    });
    return rows.map(mapearEquipo);
  }

  public async buscarEquipoPorId(id: string): Promise<RegistroEquipo | null> {
    const asset = await this.client.asset.findUnique({ where: { id } });
    return asset ? mapearEquipo(asset) : null;
  }

  public async buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null> {
    const asset = await this.client.asset.findFirst({
      where: { siteId, code: { equals: code, mode: 'insensitive' } },
    });
    return asset ? mapearEquipo(asset) : null;
  }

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
    for (const client of initial.clients ?? []) this.clients.set(client.id, { ...client });
    for (const site of initial.sites ?? []) this.sites.set(site.id, { ...site });
    for (const asset of initial.assets ?? []) this.assets.set(asset.id, { ...asset });
  }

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

  public async buscarClientePorId(id: string): Promise<RegistroCliente | null> {
    const client = this.clients.get(id);
    return client ? { ...client } : null;
  }

  public async buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null> {
    for (const client of this.clients.values()) {
      if (client.ruc === ruc) return { ...client };
    }
    return null;
  }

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

  public async actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente> {
    const client = this.clients.get(id);
    if (!client) throw new Error('CLIENTE_NO_ENCONTRADO');
    Object.assign(client, input, { updatedAt: new Date() });
    return { ...client };
  }

  public async tieneSolicitudesActivasCliente(clientId: string): Promise<boolean> {
    return this.activeClientRequests.has(clientId);
  }

  public async tieneSolicitudesActivasSede(siteId: string): Promise<boolean> {
    return this.activeSiteRequests.has(siteId);
  }

  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    return Array.from(this.sites.values())
      .filter((site) => site.clientId === clientId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((site) => ({ ...site }));
  }

  public async buscarSedePorId(id: string): Promise<RegistroSedeCliente | null> {
    const site = this.sites.get(id);
    return site ? { ...site } : null;
  }

  public async buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null> {
    for (const site of this.sites.values()) {
      if (site.clientId === clientId && site.name.toLowerCase() === name.toLowerCase()) {
        return { ...site };
      }
    }
    return null;
  }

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

  public async actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente> {
    const site = this.sites.get(id);
    if (!site) throw new Error('SEDE_NO_ENCONTRADA');
    Object.assign(site, input, { updatedAt: new Date() });
    return { ...site };
  }

  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    return Array.from(this.assets.values())
      .filter((asset) => asset.siteId === siteId)
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((asset) => ({ ...asset }));
  }

  public async buscarEquipoPorId(id: string): Promise<RegistroEquipo | null> {
    const asset = this.assets.get(id);
    return asset ? { ...asset } : null;
  }

  public async buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null> {
    for (const asset of this.assets.values()) {
      if (asset.siteId === siteId && asset.code.toLowerCase() === code.toLowerCase()) {
        return { ...asset };
      }
    }
    return null;
  }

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

  public async actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo> {
    const asset = this.assets.get(id);
    if (!asset) throw new Error('EQUIPO_NO_ENCONTRADO');
    Object.assign(asset, input, { updatedAt: new Date() });
    return { ...asset };
  }
}
