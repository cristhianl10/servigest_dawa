/**
 * apps/api/src/modules/attachments/attachments.repository.ts
 * implementa el módulo attachments (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { PrismaClient } from '@prisma/client';

/**
 * Describe la estructura de adjunto usada en attachments.repository.
 */
export interface RegistroAdjunto {
  id: string;
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  createdAt: Date;
}

/**
 * Describe la estructura de crear adjunto usada en attachments.repository.
 */
export interface EntradaCrearAdjunto {
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
}

/**
 * Describe la estructura de repositorio adjuntos usada en attachments.repository.
 */
export interface IRepositorioAdjuntos {
  /**
   * Lista listar en attachments.repository.
   * @param requestId - Valor de requestId.
   */
  listar(requestId: string): Promise<RegistroAdjunto[]>;
  /**
   * Busca por id en attachments.repository.
   * @param id - Valor de id.
   */
  buscarPorId(id: string): Promise<RegistroAdjunto | null>;
  /**
   * Crea crear en attachments.repository.
   * @param input - Valor de input.
   */
  crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto>;
  /**
   * Elimina eliminar en attachments.repository.
   * @param id - Valor de id.
   */
  eliminar(id: string): Promise<void>;
}

/**
 * Representa adjuntos prisma del módulo attachments.repository.
 */
export class RepositorioAdjuntosPrisma implements IRepositorioAdjuntos {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Lista listar en attachments.repository.
   * @param requestId - Valor de requestId.
   */
  public async listar(requestId: string): Promise<RegistroAdjunto[]> {
    const rows = await this.prisma.requestAttachment.findMany({
      where: { requestId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({ ...row }));
  }

  /**
   * Busca por id en attachments.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroAdjunto | null> {
    const row = await this.prisma.requestAttachment.findUnique({ where: { id } });
    return row ? { ...row } : null;
  }

  /**
   * Crea crear en attachments.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto> {
    const row = await this.prisma.requestAttachment.create({ data: input });
    return { ...row };
  }

  /**
   * Elimina eliminar en attachments.repository.
   * @param id - Valor de id.
   */
  public async eliminar(id: string): Promise<void> {
    await this.prisma.requestAttachment.delete({ where: { id } });
  }
}

/**
 * Representa adjuntos memoria del módulo attachments.repository.
 */
export class RepositorioAdjuntosMemoria implements IRepositorioAdjuntos {
  private attachments: RegistroAdjunto[];

  constructor(seed: RegistroAdjunto[] = []) {
    this.attachments = seed.map((item) => ({ ...item }));
  }

  /**
   * Lista listar en attachments.repository.
   * @param requestId - Valor de requestId.
   */
  public async listar(requestId: string): Promise<RegistroAdjunto[]> {
    return this.attachments
      .filter((item) => item.requestId === requestId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((item) => ({ ...item }));
  }

  /**
   * Busca por id en attachments.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroAdjunto | null> {
    const attachment = this.attachments.find((item) => item.id === id);
    return attachment ? { ...attachment } : null;
  }

  /**
   * Crea crear en attachments.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto> {
    const attachment: RegistroAdjunto = {
      id: `att-${this.attachments.length + 1}`,
      ...input,
      createdAt: new Date(),
    };
    this.attachments.push(attachment);
    return { ...attachment };
  }

  /**
   * Elimina eliminar en attachments.repository.
   * @param id - Valor de id.
   */
  public async eliminar(id: string): Promise<void> {
    this.attachments = this.attachments.filter((item) => item.id !== id);
  }
}
