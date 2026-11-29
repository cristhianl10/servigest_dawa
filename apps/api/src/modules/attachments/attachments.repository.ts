import { PrismaClient } from '@prisma/client';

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

export interface EntradaCrearAdjunto {
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
}

export interface IRepositorioAdjuntos {
  listar(requestId: string): Promise<RegistroAdjunto[]>;
  buscarPorId(id: string): Promise<RegistroAdjunto | null>;
  crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto>;
  eliminar(id: string): Promise<void>;
}

export class RepositorioAdjuntosPrisma implements IRepositorioAdjuntos {
  constructor(private readonly prisma: PrismaClient) {}

  public async listar(requestId: string): Promise<RegistroAdjunto[]> {
    const rows = await this.prisma.requestAttachment.findMany({
      where: { requestId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({ ...row }));
  }

  public async buscarPorId(id: string): Promise<RegistroAdjunto | null> {
    const row = await this.prisma.requestAttachment.findUnique({ where: { id } });
    return row ? { ...row } : null;
  }

  public async crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto> {
    const row = await this.prisma.requestAttachment.create({ data: input });
    return { ...row };
  }

  public async eliminar(id: string): Promise<void> {
    await this.prisma.requestAttachment.delete({ where: { id } });
  }
}

export class RepositorioAdjuntosMemoria implements IRepositorioAdjuntos {
  private attachments: RegistroAdjunto[];

  constructor(seed: RegistroAdjunto[] = []) {
    this.attachments = seed.map((item) => ({ ...item }));
  }

  public async listar(requestId: string): Promise<RegistroAdjunto[]> {
    return this.attachments
      .filter((item) => item.requestId === requestId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((item) => ({ ...item }));
  }

  public async buscarPorId(id: string): Promise<RegistroAdjunto | null> {
    const attachment = this.attachments.find((item) => item.id === id);
    return attachment ? { ...attachment } : null;
  }

  public async crear(input: EntradaCrearAdjunto): Promise<RegistroAdjunto> {
    const attachment: RegistroAdjunto = {
      id: `att-${this.attachments.length + 1}`,
      ...input,
      createdAt: new Date(),
    };
    this.attachments.push(attachment);
    return { ...attachment };
  }

  public async eliminar(id: string): Promise<void> {
    this.attachments = this.attachments.filter((item) => item.id !== id);
  }
}
