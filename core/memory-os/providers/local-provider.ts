import { BaseMemoryProvider } from '../contracts/base-provider';
import { IMemoryEntry } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class LocalMemoryProvider extends BaseMemoryProvider {
  public id = 'local_fs';
  private filePath: string;

  constructor(customPath?: string) {
    super();
    // Path por defecto
    const rootDir = 'c:/Users/alber/alpha-addiction';
    const geminiDir = path.join(rootDir, '.gemini');
    if (!fs.existsSync(geminiDir)) {
      try {
        fs.mkdirSync(geminiDir, { recursive: true });
      } catch (e) {
        // Fallback al path temporal del workspace
      }
    }
    this.filePath = customPath || path.join(geminiDir, 'memory.json');
  }

  public async save(entry: IMemoryEntry): Promise<void> {
    const data = this.loadData();
    data[entry.id] = entry;
    this.saveData(data);
  }

  public async get(id: string): Promise<IMemoryEntry | null> {
    const data = this.loadData();
    return data[id] || null;
  }

  public async delete(id: string): Promise<boolean> {
    const data = this.loadData();
    if (data[id]) {
      delete data[id];
      this.saveData(data);
      return true;
    }
    return false;
  }

  public async getAll(workspaceId: string): Promise<IMemoryEntry[]> {
    const data = this.loadData();
    return Object.values(data).filter((entry: IMemoryEntry) => entry.workspaceId === workspaceId);
  }

  private loadData(): Record<string, IMemoryEntry> {
    if (!fs.existsSync(this.filePath)) {
      return {};
    }
    try {
      const content = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(content || '{}');
    } catch (e) {
      console.error('[LocalMemoryProvider] Error al parsear el archivo de memoria:', e);
      return {};
    }
  }

  private saveData(data: Record<string, IMemoryEntry>): void {
    try {
      const content = JSON.stringify(data, null, 2);
      fs.writeFileSync(this.filePath, content, 'utf8');
    } catch (e) {
      console.error('[LocalMemoryProvider] Error al guardar datos en el archivo de memoria:', e);
    }
  }
}
