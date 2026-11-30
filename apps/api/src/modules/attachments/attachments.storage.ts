import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Describe la estructura de almacenamiento adjuntos usada en attachments.storage.
 */
export interface IAlmacenamientoAdjuntos {
  /**
   * Realiza la operación save en attachments.storage.
   * @param storageKey - Valor de storageKey.
   * @param content - Valor de content.
   */
  save(storageKey: string, content: Buffer): Promise<void>;
  /**
   * Realiza la operación read en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  read(storageKey: string): Promise<Buffer>;
  /**
   * Elimina eliminar en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  eliminar(storageKey: string): Promise<void>;
}

/**
 * Representa adjuntos local del módulo attachments.storage.
 */
export class AlmacenamientoAdjuntosLocal implements IAlmacenamientoAdjuntos {
  private readonly root: string;

  constructor(root: string = process.env.STORAGE_LOCAL_PATH || './storage') {
    this.root = path.resolve(root);
  }

  /**
   * Realiza la operación save en attachments.storage.
   * @param storageKey - Valor de storageKey.
   * @param content - Valor de content.
   */
  public async save(storageKey: string, content: Buffer): Promise<void> {
    const target = this.resolve(storageKey);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  /**
   * Realiza la operación read en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  public read(storageKey: string): Promise<Buffer> {
    return readFile(this.resolve(storageKey));
  }

  /**
   * Elimina eliminar en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  public async eliminar(storageKey: string): Promise<void> {
    try {
      await unlink(this.resolve(storageKey));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }

  /**
   * Realiza la operación resolve en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  private resolve(storageKey: string): string {
    const target = path.resolve(this.root, storageKey);
    if (target !== this.root && !target.startsWith(`${this.root}${path.sep}`)) {
      throw new Error('Ruta de almacenamiento inválida.');
    }
    return target;
  }
}

/**
 * Representa adjuntos memoria del módulo attachments.storage.
 */
export class AlmacenamientoAdjuntosMemoria implements IAlmacenamientoAdjuntos {
  public readonly files = new Map<string, Buffer>();

  /**
   * Realiza la operación save en attachments.storage.
   * @param storageKey - Valor de storageKey.
   * @param content - Valor de content.
   */
  public async save(storageKey: string, content: Buffer): Promise<void> {
    this.files.set(storageKey, Buffer.from(content));
  }

  /**
   * Realiza la operación read en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  public async read(storageKey: string): Promise<Buffer> {
    const content = this.files.get(storageKey);
    if (!content) throw new Error(`Archivo no encontrado: ${storageKey}`);
    return content;
  }

  /**
   * Elimina eliminar en attachments.storage.
   * @param storageKey - Valor de storageKey.
   */
  public async eliminar(storageKey: string): Promise<void> {
    this.files.delete(storageKey);
  }
}
