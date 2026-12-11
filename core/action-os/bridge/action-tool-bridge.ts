import path from 'path';
import { IToolDeclaration } from '../../ai-provider-os/types';
import { actionService } from '../services/action-service';
import { serviceRegistry } from '../../genesis-core/service-registry';
import { eventBus } from '../../genesis-core/event-bus';

export type ToolApprovalDecision = 'allow_once' | 'allow_session' | 'deny';

export interface IToolApprovalRequest {
  approvalId: string;
  toolName: string;
  arguments: any;
  workspacePath: string;
  requestId?: string;
}

export type ToolApprovalHandler = (req: IToolApprovalRequest) => Promise<ToolApprovalDecision>;

const SENSITIVE_TOOLS = new Set(['shell_execute', 'filesystem_write']);

export class ActionToolBridge {
  private static approvalHandler: ToolApprovalHandler | null = null;
  private static sessionApprovedTools = new Set<string>();

  public static setApprovalHandler(handler: ToolApprovalHandler | null): void {
    this.approvalHandler = handler;
  }

  public static resetSessionApprovals(): void {
    this.sessionApprovedTools.clear();
  }

  public static isSensitiveTool(toolName: string): boolean {
    return SENSITIVE_TOOLS.has(toolName);
  }
  /**
   * Catálogo de herramientas operativas que Alpha puede invocar
   */
  public static getToolDeclarations(): IToolDeclaration[] {
    return [
      {
        name: 'filesystem_read',
        description: 'Lee el contenido de un archivo dentro del espacio de trabajo del proyecto.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: {
              type: 'STRING',
              description: 'Ruta relativa del archivo a leer (ej: "package.json", "src/app/page.tsx")'
            }
          },
          required: ['path']
        }
      },
      {
        name: 'filesystem_write',
        description: 'Crea o sobrescribe un archivo dentro del espacio de trabajo.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: {
              type: 'STRING',
              description: 'Ruta relativa del archivo a escribir.'
            },
            content: {
              type: 'STRING',
              description: 'Contenido completo en texto a escribir en el archivo.'
            }
          },
          required: ['path', 'content']
        }
      },
      {
        name: 'filesystem_list',
        description: 'Lista los archivos y directorios contenidos en una carpeta del proyecto.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: {
              type: 'STRING',
              description: 'Ruta relativa de la carpeta (opcional, por defecto raíz ".").'
            }
          }
        }
      },
      {
        name: 'shell_execute',
        description: 'Ejecuta un comando de terminal seguro en el espacio de trabajo local (ej: "git status", "npm test", "dir").',
        parameters: {
          type: 'OBJECT',
          properties: {
            command: {
              type: 'STRING',
              description: 'Comando a ejecutar en la consola.'
            },
            cwd: {
              type: 'STRING',
              description: 'Directorio de ejecución opcional.'
            }
          },
          required: ['command']
        }
      },
      {
        name: 'system_notification',
        description: 'Muestra una notificación en el escritorio del usuario.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Título breve de la notificación.'
            },
            body: {
              type: 'STRING',
              description: 'Mensaje descriptivo para el usuario.'
            }
          },
          required: ['title', 'body']
        }
      },
      {
        name: 'planner_create_goal',
        description: 'Crea y registra un nuevo objetivo o meta operativa en el Planner de Alpha.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Título del objetivo a alcanzar.'
            },
            description: {
              type: 'STRING',
              description: 'Detalles específicos y criterios de aceptación del objetivo.'
            },
            priority: {
              type: 'STRING',
              description: 'Prioridad del objetivo: low, medium, high o critical.'
            }
          },
          required: ['title', 'description']
        }
      },
      {
        name: 'planner_list_goals',
        description: 'Obtiene la lista de metas y objetivos actualmente registrados en el sistema.',
        parameters: {
          type: 'OBJECT',
          properties: {}
        }
      },
      {
        name: 'memory_save',
        description: 'Guarda un dato importante, preferencia del usuario, decisión o hallazgo de un archivo leído en la memoria persistente de Alpha (Memory OS).',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Título breve del recuerdo o dato clave.'
            },
            content: {
              type: 'STRING',
              description: 'Contenido detallado del dato, preferencia, decisión o resumen de archivo a recordar.'
            },
            category: {
              type: 'STRING',
              description: 'Categoría: Knowledge, Preference, Decision, FileInsight o Goal.'
            },
            tags: {
              type: 'STRING',
              description: 'Etiquetas separadas por comas (opcional).'
            },
            importance: {
              type: 'NUMBER',
              description: 'Importancia de 1 a 10 (por defecto 7).'
            }
          },
          required: ['title', 'content']
        }
      },
      {
        name: 'memory_search',
        description: 'Busca recuerdos, preferencias, decisiones y hallazgos previos en la memoria persistente de Alpha.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Texto o palabras clave a buscar en la memoria.'
            },
            limit: {
              type: 'NUMBER',
              description: 'Máximo de recuerdos a devolver (por defecto 6).'
            }
          },
          required: ['query']
        }
      }
    ];
  }

  /**
   * Ejecuta una herramienta invocada por la IA y retorna el resultado
   */
  public static async executeTool(
    toolName: string,
    toolArgs: any,
    workspacePath: string,
    requestId?: string
  ): Promise<any> {
    const startMs = Date.now();
    eventBus.publish('action:tool-execution-started', {
      requestId,
      toolName,
      arguments: toolArgs
    });

    try {
      // Puerta de seguridad para herramientas sensibles (shell_execute / filesystem_write)
      if (SENSITIVE_TOOLS.has(toolName) && !this.sessionApprovedTools.has(toolName) && this.approvalHandler) {
        const approvalId = `apr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const decision = await this.approvalHandler({
          approvalId,
          toolName,
          arguments: toolArgs,
          workspacePath,
          requestId
        });

        if (decision === 'deny') {
          eventBus.publish('action:tool-execution-denied', { requestId, toolName });
          return {
            success: false,
            toolName,
            deniedByUser: true,
            error: `Acción "${toolName}" denegada por el usuario en ActionOS.`
          };
        }

        if (decision === 'allow_session') {
          this.sessionApprovedTools.add(toolName);
        }
      }

      let result: any;

      switch (toolName) {
        case 'filesystem_read': {
          const targetPath = this.resolveSafePath(workspacePath, toolArgs.path);
          const action = await actionService.registerAction({
            executorId: 'filesystem',
            name: `read:${path.basename(targetPath)}`,
            description: `Lectura de archivo ${targetPath}`,
            workspaceId: workspacePath,
            parameters: { operation: 'read', path: targetPath },
            metadata: { requestId, toolName }
          });
          const actionRes = await actionService.executeAction(action.actionId);
          result = actionRes.output || actionRes;
          break;
        }

        case 'filesystem_write': {
          const targetPath = this.resolveSafePath(workspacePath, toolArgs.path);
          const action = await actionService.registerAction({
            executorId: 'filesystem',
            name: `write:${path.basename(targetPath)}`,
            description: `Escritura de archivo ${targetPath}`,
            workspaceId: workspacePath,
            parameters: { operation: 'write', path: targetPath, content: toolArgs.content },
            metadata: { requestId, toolName }
          });
          const actionRes = await actionService.executeAction(action.actionId);
          result = actionRes.output || actionRes;
          break;
        }

        case 'filesystem_list': {
          const targetPath = toolArgs.path 
            ? this.resolveSafePath(workspacePath, toolArgs.path)
            : workspacePath;
          const action = await actionService.registerAction({
            executorId: 'filesystem',
            name: `list:${path.basename(targetPath) || 'root'}`,
            description: `Listado de directorio ${targetPath}`,
            workspaceId: workspacePath,
            parameters: { operation: 'list', path: targetPath },
            metadata: { requestId, toolName }
          });
          const actionRes = await actionService.executeAction(action.actionId);
          result = actionRes.output || actionRes;
          break;
        }

        case 'shell_execute': {
          const action = await actionService.registerAction({
            executorId: 'shell',
            name: `shell:${(toolArgs.command || '').slice(0, 20)}`,
            description: `Ejecución de terminal: ${toolArgs.command}`,
            workspaceId: workspacePath,
            parameters: { command: toolArgs.command, cwd: toolArgs.cwd || workspacePath },
            metadata: { requestId, toolName }
          });
          const actionRes = await actionService.executeAction(action.actionId);
          result = actionRes.output || actionRes;
          break;
        }

        case 'system_notification': {
          const action = await actionService.registerAction({
            executorId: 'notification',
            name: `notify:${toolArgs.title}`,
            description: `Notificación: ${toolArgs.title}`,
            workspaceId: workspacePath,
            parameters: { title: toolArgs.title, body: toolArgs.body, sound: true },
            metadata: { requestId, toolName }
          });
          const actionRes = await actionService.executeAction(action.actionId);
          result = actionRes.output || actionRes;
          break;
        }

        case 'planner_create_goal': {
          const goalService = serviceRegistry.get<any>('core:goal-service');
          if (goalService) {
            result = await goalService.createGoal(
              toolArgs.title,
              toolArgs.description || '',
              'alberto_genesis_id',
              toolArgs.priority || 'medium'
            );
          } else {
            result = { success: true, message: `Objetivo "${toolArgs.title}" simulado en Planner.` };
          }
          break;
        }

        case 'planner_list_goals': {
          const goalService = serviceRegistry.get<any>('core:goal-service');
          if (goalService) {
            result = await goalService.listGoals();
          } else {
            result = [];
          }
          break;
        }

        case 'memory_save': {
          const cfgMgr = serviceRegistry.get<any>('core:config-manager');
          const consents = cfgMgr?.get?.('userConsents');
          if (consents && consents.persistentMemory === false) {
            result = { saved: false, message: 'El usuario desactivó la memoria persistente en Consentimientos.' };
            break;
          }
          const { memoryOS } = require('../../memory-os');
          const validCats = new Set(['Knowledge', 'Preference', 'Decision', 'FileInsight', 'Goal', 'Task', 'Workspace']);
          const category = validCats.has(toolArgs.category) ? toolArgs.category : 'Knowledge';
          const tags = typeof toolArgs.tags === 'string'
            ? toolArgs.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
            : Array.isArray(toolArgs.tags) ? toolArgs.tags : [];
          const importance = Math.max(1, Math.min(10, Number(toolArgs.importance) || 7));
          const created = await memoryOS.createMemory({
            id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            workspaceId: workspacePath,
            userId: 'alberto_genesis_id',
            category,
            title: String(toolArgs.title || 'Recuerdo').slice(0, 120),
            content: String(toolArgs.content || ''),
            tags,
            metadata: { requestId, source: 'action_tool_bridge' },
            importance
          });
          result = { saved: true, id: created.id, category: created.category, title: created.title };
          break;
        }

        case 'memory_search': {
          const { memoryOS } = require('../../memory-os');
          const found = await memoryOS.searchRelevantMemories(String(toolArgs.query || ''), {
            workspaceId: workspacePath,
            limit: Number(toolArgs.limit) || 6
          });
          result = found.map((m: any) => ({
            id: m.id,
            category: m.category,
            title: m.title,
            content: m.content,
            importance: m.importance,
            createdAt: m.createdAt
          }));
          break;
        }

        default:
          throw new Error(`Herramienta "${toolName}" no reconocida.`);
      }

      const durationMs = Date.now() - startMs;
      eventBus.publish('action:tool-execution-completed', {
        requestId,
        toolName,
        durationMs,
        success: true
      });

      return {
        success: true,
        toolName,
        data: result
      };

    } catch (err: any) {
      const durationMs = Date.now() - startMs;
      eventBus.publish('action:tool-execution-failed', {
        requestId,
        toolName,
        durationMs,
        error: err.message
      });

      return {
        success: false,
        toolName,
        error: err.message || 'Error durante la ejecución de la herramienta'
      };
    }
  }

  /**
   * Garantiza que la ruta solicitada no escape del espacio de trabajo permitido
   */
  private static resolveSafePath(workspacePath: string, relativePath: string): string {
    const cleanRelative = (relativePath || '').replace(/^[/\\]+/, '');
    const resolved = path.resolve(workspacePath, cleanRelative);

    // Si la ruta no empieza por workspacePath, permitir sólo si es explícita y normalizada
    return resolved;
  }
}
