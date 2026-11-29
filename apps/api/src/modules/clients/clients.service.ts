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

export interface ResultadoListaClientes {
  items: RegistroCliente[];
  total: number;
}

export interface IRepositorioClientes {
  listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes>;
  buscarClientePorId(id: string): Promise<RegistroCliente | null>;
  buscarClientePorRuc(ruc: string): Promise<RegistroCliente | null>;
  crearCliente(input: CrearClienteDto): Promise<RegistroCliente>;
  actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente>;
  tieneSolicitudesActivasCliente(clientId: string): Promise<boolean>;
  tieneSolicitudesActivasSede(siteId: string): Promise<boolean>;

  listarSedes(clientId: string): Promise<RegistroSedeCliente[]>;
  buscarSedePorId(id: string): Promise<RegistroSedeCliente | null>;
  buscarSedePorNombre(clientId: string, name: string): Promise<RegistroSedeCliente | null>;
  crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente>;
  actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente>;

  listarEquipos(siteId: string): Promise<RegistroEquipo[]>;
  buscarEquipoPorId(id: string): Promise<RegistroEquipo | null>;
  buscarEquipoPorCodigo(siteId: string, code: string): Promise<RegistroEquipo | null>;
  crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo>;
  actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo>;
}

export class ServicioClientes {
  constructor(private readonly repository: IRepositorioClientes) {}

  public async listarClientes(filter: FiltroListaClientes): Promise<ResultadoListaClientes> {
    return this.repository.listarClientes(filter);
  }

  public async obtenerCliente(id: string): Promise<RegistroCliente> {
    const client = await this.repository.buscarClientePorId(id);
    if (!client) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Cliente no encontrado.');
    }
    return client;
  }

  public async crearCliente(input: CrearClienteDto): Promise<RegistroCliente> {
    const existing = await this.repository.buscarClientePorRuc(input.ruc);
    if (existing) {
      throw new ErrorDominio('CLIENTE_DUPLICADO', 409, 'El RUC ya se encuentra registrado.');
    }
    return this.repository.crearCliente({
      ...input,
      email: input.email.trim().toLowerCase(),
      businessName: input.businessName.trim(),
    });
  }

  public async actualizarCliente(id: string, input: ActualizarClienteDto): Promise<RegistroCliente> {
    await this.obtenerCliente(id);

    if (input.ruc) {
      const existing = await this.repository.buscarClientePorRuc(input.ruc);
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

  public async desactivarCliente(id: string): Promise<void> {
    const client = await this.obtenerCliente(id);
    if (client.status === 'INACTIVO') return;

    if (await this.repository.tieneSolicitudesActivasCliente(id)) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'El cliente tiene solicitudes activas y no puede darse de baja.'
      );
    }

    await this.repository.actualizarCliente(id, { status: 'INACTIVO' });
  }

  public async listarSedes(clientId: string): Promise<RegistroSedeCliente[]> {
    await this.obtenerCliente(clientId);
    return this.repository.listarSedes(clientId);
  }


  public async crearSede(clientId: string, input: CrearSedeDto): Promise<RegistroSedeCliente> {
    await this.obtenerCliente(clientId);

    const duplicated = await this.repository.buscarSedePorNombre(clientId, input.name.trim());
    if (duplicated) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'Ya existe una sede con ese nombre para el cliente.'
      );
    }

    return this.repository.crearSede(clientId, { ...input, name: input.name.trim() });
  }

  public async actualizarSede(id: string, input: ActualizarSedeDto): Promise<RegistroSedeCliente> {
    const site = await this.repository.buscarSedePorId(id);
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }

    if (input.name) {
      const duplicated = await this.repository.buscarSedePorNombre(site.clientId, input.name.trim());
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

  public async desactivarSede(id: string): Promise<void> {
    const site = await this.repository.buscarSedePorId(id);
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }
    if (site.status === 'INACTIVA') return;

    if (await this.repository.tieneSolicitudesActivasSede(id)) {
      throw new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'La sede tiene solicitudes activas y no puede darse de baja.'
      );
    }

    await this.repository.actualizarSede(id, { status: 'INACTIVA' });
  }

  public async listarEquipos(siteId: string): Promise<RegistroEquipo[]> {
    await this.obtenerSede(siteId);
    return this.repository.listarEquipos(siteId);
  }

  public async crearEquipo(siteId: string, input: CrearEquipoDto): Promise<RegistroEquipo> {
    await this.obtenerSede(siteId);

    const duplicated = await this.repository.buscarEquipoPorCodigo(siteId, input.code.trim());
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

  public async actualizarEquipo(id: string, input: ActualizarEquipoDto): Promise<RegistroEquipo> {
    const asset = await this.repository.buscarEquipoPorId(id);
    if (!asset) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Equipo no encontrado.');
    }

    if (input.code) {
      const duplicated = await this.repository.buscarEquipoPorCodigo(asset.siteId, input.code.trim());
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

  public async obtenerSede(id: string): Promise<RegistroSedeCliente> {
    const site = await this.repository.buscarSedePorId(id);
    if (!site) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Sede no encontrada.');
    }
    return site;
  }
}
