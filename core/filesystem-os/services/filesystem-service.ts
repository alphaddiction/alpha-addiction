import { IFileService, IFileProvider, IFileIndexer, IFileWatcher, IFileMetadata } from '../contracts/types';
import { serviceRegistry } from '../../genesis-core/service-registry';
import * as path from 'path';

export class FilesystemService implements IFileService {
  private provider: IFileProvider;
  private indexer: IFileIndexer;
  private watcher: IFileWatcher;
  private activeWorkspaceId: string | null = null;
  private activeWorkspaceRoot: string | null = null;

  constructor(provider: IFileProvider, indexer: IFileIndexer, watcher: IFileWatcher) {
    this.provider = provider;
    this.indexer = indexer;
    this.watcher = watcher;
  }

  public async initialize(): Promise<void> {
    this.logInfo('Filesystem OS inicializado y a la espera de Workspace.');

    // Escuchar reactivamente la selección de Workspace en el EventBus
    try {
      const eventBus = serviceRegistry.get<any>('core:event-bus');
      if (eventBus) {
        eventBus.subscribe('workspace:selected', async (event: any) => {
          const workspaceId = event.payload.workspaceId;
          await this.switchWorkspace(workspaceId);
        });

        eventBus.subscribe('workspace:loaded', async (event: any) => {
          const workspaceId = event.payload.workspaceId;
          await this.switchWorkspace(workspaceId);
        });
      }
    } catch (e) {
      // Ignorar si el bus de eventos no está listo
    }
  }

  public async switchWorkspace(workspaceId: string): Promise<void> {
    try {
      const wsService = serviceRegistry.get<any>('core:workspace-service');
      const ws = await wsService.getActiveWorkspace();
      if (!ws) return;

      this.activeWorkspaceId = workspaceId;
      // Por defecto, si el workspace no define ruta, usar process.cwd()
      this.activeWorkspaceRoot = ws.configuration?.path || process.cwd();

      this.logInfo(`Conmutando Filesystem OS a Workspace "${ws.name}". Raíz: "${this.activeWorkspaceRoot}"`);
      
      // Iniciar el indexador recursivo
      await this.indexer.indexWorkspace(this.activeWorkspaceRoot!, workspaceId);
      
      // Iniciar el watcher
      await this.watcher.start(this.activeWorkspaceRoot!, workspaceId);
      
      this.recordMetrics();
    } catch (err: any) {
      this.logError(`Fallo al conmutar workspace en Filesystem OS: ${err.message}`);
    }
  }

  public async readFile(filePath: string): Promise<string> {
    const start = Date.now();
    const resolved = await this.sanitizePath(filePath);
    this.logInfo(`Lectura de archivo: "${resolved}"`);
    try {
      const content = await this.provider.readFile(resolved);
      this.recordLatency('read', Date.now() - start);
      return content;
    } catch (e: any) {
      this.logError(`Fallo en lectura de "${filePath}": ${e.message}`);
      throw e;
    }
  }

  public async writeFile(filePath: string, content: string): Promise<void> {
    const start = Date.now();
    const resolved = await this.sanitizePath(filePath);
    this.logInfo(`Escritura de archivo: "${resolved}"`);
    try {
      await this.provider.writeFile(resolved, content);
      
      // Reindexar en caliente
      if (this.activeWorkspaceId && this.activeWorkspaceRoot) {
        await this.indexer.indexWorkspace(this.activeWorkspaceRoot, this.activeWorkspaceId);
      }

      this.recordLatency('write', Date.now() - start);
    } catch (e: any) {
      this.logError(`Fallo en escritura de "${filePath}": ${e.message}`);
      throw e;
    }
  }

  public async copy(src: string, dest: string): Promise<void> {
    const resolvedSrc = await this.sanitizePath(src);
    const resolvedDest = await this.sanitizePath(dest);
    this.logInfo(`Copia de archivo: "${resolvedSrc}" -> "${resolvedDest}"`);
    await this.provider.copy(resolvedSrc, resolvedDest);
    
    if (this.activeWorkspaceId && this.activeWorkspaceRoot) {
      await this.indexer.indexWorkspace(this.activeWorkspaceRoot, this.activeWorkspaceId);
    }
  }

  public async move(src: string, dest: string): Promise<void> {
    const resolvedSrc = await this.sanitizePath(src);
    const resolvedDest = await this.sanitizePath(dest);
    this.logInfo(`Movimiento de archivo: "${resolvedSrc}" -> "${resolvedDest}"`);
    await this.provider.move(resolvedSrc, resolvedDest);

    if (this.activeWorkspaceId && this.activeWorkspaceRoot) {
      await this.indexer.indexWorkspace(this.activeWorkspaceRoot, this.activeWorkspaceId);
    }
  }

  public async delete(filePath: string): Promise<boolean> {
    const resolved = await this.sanitizePath(filePath);
    this.logInfo(`Eliminación de archivo/carpeta: "${resolved}"`);
    const success = await this.provider.delete(resolved);
    
    if (success && this.activeWorkspaceId && this.activeWorkspaceRoot) {
      await this.indexer.indexWorkspace(this.activeWorkspaceRoot, this.activeWorkspaceId);
    }
    return success;
  }

  public async createDirectory(dirPath: string): Promise<void> {
    const resolved = await this.sanitizePath(dirPath);
    this.logInfo(`Creación de directorio: "${resolved}"`);
    await this.provider.createDirectory(resolved);
  }

  public async listDirectory(dirPath: string): Promise<IFileMetadata[]> {
    const resolved = await this.sanitizePath(dirPath);
    const all = await this.indexer.getFiles(this.activeWorkspaceId || 'default');
    
    // Filtrar los archivos que pertenecen a este subdirectorio relativo
    const relDir = path.relative(this.activeWorkspaceRoot || process.cwd(), resolved).replace(/\\/g, '/');
    
    if (relDir === '' || relDir === '.') {
      // Filtrar sólo primer nivel
      return all.filter(f => !f.path.includes('/'));
    }
    
    return all.filter(f => f.path.startsWith(relDir + '/') && f.path.substring(relDir.length + 1).split('/').length === 1);
  }

  public async searchFiles(query: string): Promise<IFileMetadata[]> {
    return this.indexer.searchFiles(this.activeWorkspaceId || 'default', query);
  }

  private async sanitizePath(filePath: string): Promise<string> {
    if (!this.activeWorkspaceRoot) {
      try {
        const wsService = serviceRegistry.get<any>('core:workspace-service');
        const active = await wsService.getActiveWorkspace();
        this.activeWorkspaceRoot = active?.configuration?.path || process.cwd();
        this.activeWorkspaceId = active?.workspaceId || 'default';
      } catch (e) {
        this.activeWorkspaceRoot = process.cwd();
      }
    }

    const wsRootResolved = path.resolve(this.activeWorkspaceRoot!);
    const targetResolved = path.resolve(this.activeWorkspaceRoot!, filePath);

    if (!targetResolved.startsWith(wsRootResolved)) {
      throw new Error(`Acceso denegado: La ruta "${filePath}" excede los límites del Workspace activo.`);
    }

    return targetResolved;
  }

  private logInfo(msg: string): void {
    try {
      const logger = serviceRegistry.get<any>('core:logger');
      if (logger) logger.info('FilesystemOS', msg);
    } catch (e) {
      console.log(`[FilesystemOS] [INFO] ${msg}`);
    }
  }

  private logError(msg: string): void {
    try {
      const logger = serviceRegistry.get<any>('core:logger');
      if (logger) logger.error('FilesystemOS', msg);
    } catch (e) {
      console.error(`[FilesystemOS] [ERROR] ${msg}`);
    }
  }

  private recordLatency(op: string, ms: number): void {
    try {
      const health = serviceRegistry.get<any>('core:health-monitor');
      if (health) {
        health.recordResponseTime('FilesystemOS', ms);
      }
    } catch (e) {}
  }

  private recordMetrics(): void {
    try {
      const health = serviceRegistry.get<any>('core:health-monitor');
      if (health && this.activeWorkspaceId) {
        this.indexer.getFiles(this.activeWorkspaceId).then(files => {
          health.recordResponseTime('FilesystemOS_IndexSize', files.length);
        });
      }
    } catch (e) {}
  }
}
