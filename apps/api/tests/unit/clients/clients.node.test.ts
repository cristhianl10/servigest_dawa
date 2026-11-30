/**
 * apps/api/tests/unit/clients/clients.node.test.ts
 * contiene pruebas automatizadas del proyecto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ServicioClientes } from '../../../src/modules/clients/clients.service.ts';
import { ControladorClientes } from '../../../src/modules/clients/clients.controller.ts';
import { RepositorioClientesMemoria } from '../../../src/modules/clients/clients.repository.ts';
import { ErrorDominio } from '../../../src/domain/errors/domain-error.ts';
import type { RegistroEquipo, RegistroCliente, RegistroSedeCliente } from '../../../src/modules/clients/clients.service.ts';

describe('Módulo de Clientes, Sedes y Equipos (TC-CLI)', () => {
  function crearEscenario() {
    const now = new Date('2026-11-01T10:00:00Z');
    const client: RegistroCliente = {
      id: 'cli-1',
      ruc: '0992345678001',
      businessName: 'Banco de Guayaquil S.A.',
      tradeName: 'Banco Guayaquil',
      email: 'contacto@bancoguayaquil.com',
      phone: '042599999',
      address: 'Pichincha y P. Icaza',
      status: 'ACTIVO',
      createdAt: now,
      updatedAt: now,
    };
    const site: RegistroSedeCliente = {
      id: 'site-1',
      clientId: 'cli-1',
      name: 'Matriz Centro',
      address: 'Pichincha 107',
      city: 'Guayaquil',
      contactName: 'Carlos Benites',
      contactPhone: '0991112233',
      status: 'ACTIVA',
      createdAt: now,
      updatedAt: now,
    };
    const asset: RegistroEquipo = {
      id: 'asset-1',
      siteId: 'site-1',
      code: 'SRV-01',
      name: 'Servidor Principal',
      assetType: 'Servidor',
      serialNumber: 'SN-001',
      status: 'OPERATIVO',
      createdAt: now,
      updatedAt: now,
    };

    const repository = new RepositorioClientesMemoria({
      clients: [client],
      sites: [site],
      assets: [asset],
    });
    const service = new ServicioClientes(repository);
    return { repository, service, client, site, asset };
  }

  it('TC-CLI-01: lista y busca clientes con paginación', async () => {
    const { service } = crearEscenario();

    const all = await service.listarClientes({ page: 1, pageSize: 20 });
    assert.strictEqual(all.total, 1);
    assert.strictEqual(all.items[0].ruc, '0992345678001');

    const search = await service.listarClientes({ page: 1, pageSize: 20, search: 'guayaquil' });
    assert.strictEqual(search.total, 1);

    const none = await service.listarClientes({ page: 1, pageSize: 20, status: 'INACTIVO' });
    assert.strictEqual(none.total, 0);
  });

  it('TC-CLI-02: rechaza RUC duplicado con 409 CLIENTE_DUPLICADO', async () => {
    const { service } = crearEscenario();

    await assert.rejects(
      async () =>
        service.crearCliente({
          ruc: '0992345678001',
          businessName: 'Otra Empresa',
          email: 'otra@empresa.ec',
        }),
      (err: any) => err instanceof ErrorDominio && err.code === 'CLIENTE_DUPLICADO'
    );
  });

  it('TC-CLI-03: crea cliente, sede y equipo con unicidad', async () => {
    const { service } = crearEscenario();

    const client = await service.crearCliente({
      ruc: '0991234567001',
      businessName: 'Corporación Favorita C.A.',
      email: 'servicios@favorita.ec',
    });
    assert.strictEqual(client.status, 'ACTIVO');

    const site = await service.crearSede(client.id, {
      name: 'Hipermercado Policentro',
      address: 'Av. Kennedy',
      city: 'Guayaquil',
    });
    assert.strictEqual(site.status, 'ACTIVA');

    await assert.rejects(
      async () =>
        service.crearSede(client.id, {
          name: 'Hipermercado Policentro',
          address: 'Otra dirección',
          city: 'Guayaquil',
        }),
      (err: any) => err instanceof ErrorDominio && err.code === 'ENTIDAD_EN_USO'
    );

    const asset = await service.crearEquipo(site.id, {
      code: 'UPS-01',
      name: 'UPS Principal',
      assetType: 'UPS',
    });
    assert.strictEqual(asset.siteId, site.id);

    await assert.rejects(
      async () =>
        service.crearEquipo(site.id, {
          code: 'UPS-01',
          name: 'UPS Duplicada',
        }),
      (err: any) => err instanceof ErrorDominio && err.code === 'ENTIDAD_EN_USO'
    );
  });

  it('TC-CLI-04: bloquea baja de cliente o sede con solicitudes activas', async () => {
    const { service, repository } = crearEscenario();

    repository.activeClientRequests.add('cli-1');
    await assert.rejects(
      async () => service.desactivarCliente('cli-1'),
      (err: any) => err instanceof ErrorDominio && err.code === 'ENTIDAD_EN_USO'
    );

    repository.activeClientRequests.delete('cli-1');
    repository.activeSiteRequests.add('site-1');
    await assert.rejects(
      async () => service.desactivarSede('site-1'),
      (err: any) => err instanceof ErrorDominio && err.code === 'ENTIDAD_EN_USO'
    );
  });

  it('TC-CLI-05: baja lógica de cliente y actualización de equipo', async () => {
    const { service } = crearEscenario();

    const updated = await service.actualizarEquipo('asset-1', {
      status: 'FUERA_SERVICIO',
      name: 'Servidor Principal (revisión)',
    });
    assert.strictEqual(updated.status, 'FUERA_SERVICIO');

    await service.desactivarCliente('cli-1');
    const client = await service.obtenerCliente('cli-1');
    assert.strictEqual(client.status, 'INACTIVO');
  });

  it('TC-CLI-07: CLIENTE solo accede a equipos de sus propias sedes', async () => {
    const { service } = crearEscenario();
    const controller = new ControladorClientes(service);

    const call = async (clientId: string) => {
      let error: unknown;
      let statusCode = 0;
      let payload: unknown;
      const res = {
        locals: { user: { id: 'user-1', role: 'CLIENTE', clientId } },
        status(code: number) {
          statusCode = code;
          return this;
        },
        json(body: unknown) {
          payload = body;
          return this;
        },
      };

      await controller.listarEquipos(
        { params: { id: 'site-1' } } as any,
        res as any,
        ((err?: unknown) => {
          error = err;
        }) as any
      );

      return { error, statusCode, payload };
    };

    const forbidden = await call('cli-otro');
    assert.ok(forbidden.error instanceof ErrorDominio);
    assert.strictEqual((forbidden.error as ErrorDominio).httpStatus, 404);

    const allowed = await call('cli-1');
    assert.strictEqual(allowed.error, undefined);
    assert.strictEqual(allowed.statusCode, 200);
    assert.strictEqual((allowed.payload as { data: unknown[] }).data.length, 1);
  });

  it('TC-CLI-06: detalle de cliente incluye sus sedes', async () => {
    const { service } = crearEscenario();

    const client = await service.obtenerCliente('cli-1');
    const sites = await service.listarSedes(client.id);
    assert.strictEqual(sites.length, 1);
    assert.strictEqual(sites[0].name, 'Matriz Centro');

    const assets = await service.listarEquipos(sites[0].id);
    assert.strictEqual(assets.length, 1);
  });
});
