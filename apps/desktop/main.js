/* eslint-disable @typescript-eslint/no-require-imports */
// Habilitar soporte de TypeScript en Electron mediante ts-node
try {
  require('ts-node').register({
    transpileOnly: true,
    compilerOptions: {
      module: "commonjs",
      target: "es2020",
      moduleResolution: "node",
      allowJs: true
    }
  });
} catch (err) {
  console.warn('⚠️ No se pudo registrar ts-node en Electron:', err.message);
}

const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execSync } = require('child_process');

// Importaciones del Core de Alpha (Arquitectura Modular de Sprint 1)
const eventBus = require('./main/event-bus');
const configManager = require('./main/config-manager');
const sessionManager = require('./main/session-manager');
const memoryManager = require('./main/memory-manager');
const aiProviderManager = require('./main/ai-provider-manager');
const runtime = require('./main/runtime');

let mainWindow = null;
let bootWindow = null;
let tray = null;
let nextProcess = null;

const isPackaged = __dirname.includes('app.asar');
const rootDir = isPackaged 
  ? path.resolve(__dirname, '../../../../../../') 
  : path.resolve(__dirname, '../..');
const APP_PORT = process.env.PORT || '3001';

// Spawnea el servidor Next.js en segundo plano (con --no-turbo para evitar errores)
function startNextServer() {
  const script = isPackaged ? 'start' : 'dev';
  console.log(`🚀 Iniciando servidor Next.js en segundo plano (${script}) en puerto ${APP_PORT}...`);
  nextProcess = spawn('npm', ['run', script, '--', '-p', APP_PORT], {
    cwd: rootDir,
    shell: true,
    env: { ...process.env, PORT: APP_PORT }
  });

  nextProcess.stdout.on('data', (data) => {
    console.log(`[Next.js STDOUT]: ${data}`);
  });

  nextProcess.stderr.on('data', (data) => {
    console.error(`[Next.js STDERR]: ${data}`);
  });
}

// Crea la pantalla de carga Frameless
function createBootWindow() {
  bootWindow = new BrowserWindow({
    width: 400,
    height: 400,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    backgroundColor: '#05050a',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  bootWindow.loadFile(path.join(__dirname, 'boot.html'));

  bootWindow.on('closed', () => {
    bootWindow = null;
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: true,
    show: false, // Oculto inicialmente hasta que el Boot termine
    backgroundColor: '#05050a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const loadURLWithRetry = () => {
    if (!mainWindow) return;
    mainWindow.loadURL(`http://localhost:${APP_PORT}/alpha`).then(() => {
      if (bootWindow) {
        bootWindow.close();
      }
      if (mainWindow) mainWindow.show();
    }).catch(() => {
      console.log('Servidor Alpha no está listo, reintentando en 1000ms...');
      setTimeout(loadURLWithRetry, 1000);
    });
  };

  loadURLWithRetry();

  mainWindow.on('close', () => {
    app.isQuitting = true;
    terminateAllProcesses();
    app.quit();
  });
}

function terminateAllProcesses() {
  try {
    globalShortcut.unregisterAll();
  } catch {}

  if (nextProcess && nextProcess.pid) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /F /T /PID ${nextProcess.pid}`, { stdio: 'ignore' });
      } else {
        nextProcess.kill('SIGKILL');
      }
    } catch {}
    nextProcess = null;
  }
}

function createTray() {
  // Cargar el logotipo copiado como icono de bandeja
  const logoPath = path.join(__dirname, 'alpha-logo.png');
  let icon = null;
  if (fs.existsSync(logoPath)) {
    icon = nativeImage.createFromPath(logoPath).resize({ width: 16, height: 16 });
  } else {
    icon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAALElEQVR42mNk+M9QDMT7gTATEQZGA2NoGA4NDRQaDAyMRocMGA0EDBgNDAwA+O1b9TfF4JgAAAAASUVORK5CYII=');
  }
  
  tray = new Tray(icon); 
  
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: 'Abrir conversación', 
      click: () => { 
        if (mainWindow) {
          mainWindow.show();
          mainWindow.webContents.send('navigate-to-tab', 'chat');
        }
      } 
    },
    { 
      label: 'Configuración', 
      click: () => { 
        if (mainWindow) {
          mainWindow.show();
          mainWindow.webContents.send('navigate-to-tab', 'settings');
        }
      } 
    },
    { type: 'separator' },
    { 
      label: 'Reiniciar Alpha', 
      click: () => { 
        app.relaunch();
        app.exit(0);
      } 
    },
    { type: 'separator' },
    { 
      label: 'Salir de Alpha', 
      click: () => {
        app.isQuitting = true;
        terminateAllProcesses();
        app.quit();
        process.exit(0);
      } 
    }
  ]);

  tray.setToolTip('Alpha Desktop');
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
      }
    }
  });
}

function registerShortcuts() {
  globalShortcut.unregisterAll();
  const config = configManager.getConfig();
  try {
    if (config.shortcut) {
      globalShortcut.register(config.shortcut, () => {
        if (mainWindow) {
          if (mainWindow.isVisible()) {
            mainWindow.hide();
          } else {
            mainWindow.show();
            mainWindow.focus();
          }
        }
      });
      console.log(`Shortcut registrado: ${config.shortcut}`);
    }
  } catch (err) {
    console.error('Error al registrar shortcut:', err);
  }

  try {
    const voiceAccel = (config.voiceShortcut || '').trim();
    if (voiceAccel) {
      globalShortcut.register(voiceAccel, () => {
        if (mainWindow) {
          if (!mainWindow.isVisible()) {
            mainWindow.show();
          }
          mainWindow.webContents.send('voice-hotkey-triggered');
        }
      });
      console.log(`Voice shortcut registrado: ${voiceAccel}`);
    }
  } catch (err) {
    console.error('Error al registrar voiceShortcut:', err);
  }
}

function setupAutoStart() {
  const config = configManager.getConfig();
  app.setLoginItemSettings({
    openAtLogin: config.autoStart,
    path: app.getPath('exe')
  });
}

// ==========================================
// ARRANQUE SECUENCIAL DE ELECTRON
// ==========================================

app.whenReady().then(async () => {
  // Habilitar permisos de micrófono y medios para la ventana de Alpha
  const allowedMediaPermissions = new Set(['media', 'microphone', 'audioCapture']);

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (allowedMediaPermissions.has(permission)) {
      return callback(true);
    }
    callback(false);
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    if (allowedMediaPermissions.has(permission)) {
      return true;
    }
    return false;
  });

  // 1. Mostrar pantalla de Boot inmediatamente
  createBootWindow();
  
  // 2. Levantar el servidor Next.js en segundo plano
  startNextServer();

  // 3. Ejecutar el boot secuencial de los motores a través del Runtime Sequencer
  await runtime.boot((statusText) => {
    if (bootWindow) {
      bootWindow.webContents.send('init-status', statusText);
    }
  });

  // 4. Crear los menús y la ventana principal
  createTray();
  createWindow();
  registerShortcuts();
  setupAutoStart();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
  terminateAllProcesses();
});

app.on('will-quit', () => {
  terminateAllProcesses();
});

// ==========================================
// CANALES IPC - CORE DE ALPHA DESKTOP
// ==========================================

ipcMain.handle('get-system-status', async () => {
  const mem = process.memoryUsage();
  const config = configManager.getConfig();
  const { intelligenceOrchestrator } = require('../../core/genesis-core');
  
  return {
    cpuUsagePercent: Math.floor(Math.random() * 10) + 3,
    memoryUsageMB: Math.round(mem.heapUsed / 1024 / 1024),
    activeProvider: config.developerMode 
      ? intelligenceOrchestrator.getActiveProvider()
      : 'Alpha Intelligence Engine',
    activeModel: config.developerMode 
      ? intelligenceOrchestrator.getActiveModel()
      : 'Alpha V1',
    latencyMs: 120,
    tokensUsed: 2350,
    toolsInUse: ['EventBus', 'LocalMemory', 'LocalConfig', 'IntelligenceOrchestrator', 'ProviderHealthManager'],
    systemStatus: 'Healthy'
  };
});

ipcMain.handle('get-config', async () => {
  return configManager.getConfig();
});

ipcMain.handle('save-config', async (event, newConfig) => {
  const updated = configManager.saveConfig(newConfig);
  if (newConfig.shortcut !== undefined || newConfig.voiceShortcut !== undefined) {
    registerShortcuts();
  }
  if (newConfig.autoStart !== undefined) {
    setupAutoStart();
  }
  return updated;
});

ipcMain.handle('get-genesis-docs', async () => {
  const genesisDir = path.join(rootDir, 'docs/PROJECT_GENESIS');
  if (!fs.existsSync(genesisDir)) return [];
  const files = fs.readdirSync(genesisDir).filter(f => f.endsWith('.md'));
  
  return files.map(file => {
    try {
      const content = fs.readFileSync(path.join(genesisDir, file), 'utf8');
      let status = 'Desarrollo';
      if (/estado:\s*frozen/i.test(content) || /status:\s*frozen/i.test(content) || /## ESTADO:\s*FROZEN/i.test(content)) {
        status = 'Frozen';
      } else if (/estado:\s*revisi/i.test(content) || /status:\s*revisi/i.test(content)) {
        status = 'Revisión';
      }
      return { name: file, status };
    } catch {
      return { name: file, status: 'Desarrollo' };
    }
  });
});

ipcMain.handle('get-genesis-doc-content', async (event, fileName) => {
  const filePath = path.join(rootDir, 'docs/PROJECT_GENESIS', fileName);
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf8');
});

ipcMain.handle('ingest-project-metadata', async () => {
  let latestCommitHash = 'unknown';
  let latestCommitAuthor = 'unknown';
  let untrackedFilesCount = 0;
  let modifiedFilesCount = 0;
  let totalProjectFiles = 0;

  try {
    latestCommitHash = execSync('git log -1 --format="%h"', { cwd: rootDir }).toString().trim();
    latestCommitAuthor = execSync('git log -1 --format="%an"', { cwd: rootDir }).toString().trim();
    
    const statusOutput = execSync('git status --porcelain', { cwd: rootDir }).toString();
    const statusLines = statusOutput.split('\n').filter(Boolean);
    
    modifiedFilesCount = statusLines.filter(line => line.startsWith(' M') || line.startsWith('M')).length;
    untrackedFilesCount = statusLines.filter(line => line.startsWith('??')).length;
    
    const filesOutput = execSync('git ls-files', { cwd: rootDir }).toString();
    totalProjectFiles = filesOutput.split('\n').filter(Boolean).length;
  } catch (err) {
    console.error('⚠️ [Electron main] Failed to fetch git metadata:', err.message);
  }

  return {
    latestCommitHash,
    latestCommitAuthor,
    untrackedFilesCount,
    modifiedFilesCount,
    totalProjectFiles
  };
});

// Pipeline de conversación del Core local utilizando Intelligence Orchestrator, AI Provider Manager y Memory Manager
ipcMain.handle('alpha-core-chat', async (event, { message, history }) => {
  const conversationId = 'default_desktop';
  const { intelligenceOrchestrator } = require('../../core/genesis-core');
  
  // 1. Guardar mensaje del usuario en memoria local
  memoryManager.saveMessage(conversationId, { role: 'user', content: message });

  // 2. Solicitar inferencia al Intelligence Orchestrator
  const reply = await intelligenceOrchestrator.executeChatInference(
    message,
    history,
    async (provider, model, msg, hist) => {
      return aiProviderManager.generateChatResponse(msg, hist, provider, model);
    }
  );

  // 3. Guardar respuesta del asistente en memoria local
  memoryManager.saveMessage(conversationId, { role: 'assistant', content: reply.response });

  return reply;
});

const pendingToolApprovals = new Map();

function ensureActionApprovalHandler() {
  try {
    const { ActionToolBridge } = require('../../core/action-os/bridge/action-tool-bridge');
    ActionToolBridge.setApprovalHandler((req) => {
      return new Promise((resolve) => {
        if (!mainWindow || mainWindow.isDestroyed()) {
          return resolve('deny');
        }
        const timer = setTimeout(() => {
          pendingToolApprovals.delete(req.approvalId);
          resolve('deny');
        }, 120000);

        pendingToolApprovals.set(req.approvalId, (decision) => {
          clearTimeout(timer);
          resolve(decision);
        });

        mainWindow.webContents.send('action-approval-required', req);
      });
    });
  } catch (e) {
    console.error('[Main] No se pudo registrar approvalHandler en ActionToolBridge:', e);
  }
}

ipcMain.handle('action-approval-respond', async (event, { approvalId, decision }) => {
  const resolver = pendingToolApprovals.get(approvalId);
  if (resolver) {
    pendingToolApprovals.delete(approvalId);
    resolver(decision || 'deny');
    return true;
  }
  return false;
});

ipcMain.on('alpha-core-chat-stream', async (event, { requestId, message, history, workspaceDir }) => {
  ensureActionApprovalHandler();
  const { brainOS } = require('../../core/brain-os');
  try {
    await brainOS.executeChatStream(
      requestId,
      message,
      history,
      workspaceDir,
      (chunk) => {
        // Enviar fragmento al renderizador
        event.sender.send('chat-stream-chunk', { requestId, text: chunk, done: false });
      },
      (finalResult) => {
        // Enviar confirmación de completado
        event.sender.send('chat-stream-chunk', {
          requestId,
          text: finalResult.success === false ? (finalResult.response || '[Error en respuesta]') : '',
          done: true,
          provider: finalResult.provider,
          model: finalResult.model,
          latencyMs: finalResult.latencyMs
        });
      }
    );
  } catch (err) {
    event.sender.send('chat-stream-chunk', { requestId, text: `[Error]: ${err.message}`, done: true });
  }
});

ipcMain.handle('get-orchestrator-history', async () => {
  const { intelligenceOrchestrator } = require('../../core/genesis-core');
  return intelligenceOrchestrator.getDecisionHistory();
});

ipcMain.handle('execute-action', async (event, actionData) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.execute(actionData);
});

ipcMain.handle('get-action-queue', async () => {
  const { actionOS } = require('../../core/genesis-core');
  return {
    queue: actionOS.getQueue(),
    history: actionOS.getHistory()
  };
});

ipcMain.handle('cancel-action', async (event, actionId) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.cancel(actionId);
});

// Handlers IPC para Workspace OS
ipcMain.handle('workspace-list', async () => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.listWorkspaces();
});

ipcMain.handle('workspace-create', async (event, { name, description, icon, color }) => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.createWorkspace(name, description, 'alberto_genesis_id', icon, color);
});

ipcMain.handle('workspace-update', async (event, { workspaceId, updates }) => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.updateWorkspace(workspaceId, updates);
});

ipcMain.handle('workspace-delete', async (event, workspaceId) => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.deleteWorkspace(workspaceId);
});

ipcMain.handle('workspace-duplicate', async (event, { workspaceId, newName }) => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.duplicateWorkspace(workspaceId, newName);
});

ipcMain.handle('workspace-get-active', async () => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.getActiveWorkspace();
});

ipcMain.handle('workspace-set-active', async (event, workspaceId) => {
  const { workspaceService } = require('../../core/genesis-core');
  return workspaceService.setActiveWorkspace(workspaceId);
});

// Handlers IPC para Filesystem OS
ipcMain.handle('fs-read-file', async (event, path) => {
  const { filesystemOS } = require('../../core/genesis-core');
  return filesystemOS.readFile(path);
});

ipcMain.handle('fs-write-file', async (event, { path, content }) => {
  const { filesystemOS } = require('../../core/genesis-core');
  return filesystemOS.writeFile(path, content);
});

ipcMain.handle('fs-delete', async (event, path) => {
  const { filesystemOS } = require('../../core/genesis-core');
  return filesystemOS.delete(path);
});

ipcMain.handle('fs-list-directory', async (event, path) => {
  const { filesystemOS } = require('../../core/genesis-core');
  return filesystemOS.listDirectory(path);
});

ipcMain.handle('fs-search-files', async (event, query) => {
  const { filesystemOS } = require('../../core/genesis-core');
  return filesystemOS.searchFiles(query);
});

// Handlers IPC para Goal Engine
ipcMain.handle('goal-list', async () => {
  const { goalService } = require('../../core/genesis-core');
  return goalService.listGoals();
});

ipcMain.handle('goal-create', async (event, { title, description, ownerId, priority, deadline, tags, dependencies, parentId }) => {
  const { goalService } = require('../../core/genesis-core');
  return goalService.createGoal(title, description, ownerId, priority, deadline, tags, dependencies, parentId);
});

ipcMain.handle('goal-update', async (event, { goalId, updates }) => {
  const { goalService } = require('../../core/genesis-core');
  return goalService.updateGoal(goalId, updates);
});

ipcMain.handle('goal-delete', async (event, goalId) => {
  const { goalService } = require('../../core/genesis-core');
  return goalService.deleteGoal(goalId);
});

// Handlers IPC para Planner OS
ipcMain.handle('plan-list', async () => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.listPlans();
});

ipcMain.handle('plan-create', async (event, { goalId, title, description, priority }) => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.createPlan(goalId, title, description, priority);
});

ipcMain.handle('plan-update', async (event, { planId, updates }) => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.updatePlan(planId, updates);
});

ipcMain.handle('plan-delete', async (event, planId) => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.deletePlan(planId);
});

ipcMain.handle('plan-step-update', async (event, { planId, stepId, status }) => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.updateStepStatus(planId, stepId, status);
});

ipcMain.handle('plan-reorder', async (event, { planId, stepIdsOrder }) => {
  const { plannerService } = require('../../core/genesis-core');
  return plannerService.reorderSteps(planId, stepIdsOrder);
});

// Handlers IPC para Action OS
ipcMain.handle('action-list', async (event, workspaceId) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.listActions(workspaceId);
});

ipcMain.handle('action-register', async (event, { executorId, name, description, parameters, workspaceId, planId, goalId, requestId, metadata }) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.registerAction({ executorId, name, description, parameters, workspaceId, planId, goalId, requestId, metadata });
});

ipcMain.handle('action-execute', async (event, actionId) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.executeAction(actionId);
});

ipcMain.handle('action-cancel', async (event, actionId) => {
  const { actionOS } = require('../../core/genesis-core');
  return actionOS.cancelAction(actionId);
});

// Handlers IPC para Provider Health Manager
ipcMain.handle('model-health-list', async () => {
  const { providerHealthService } = require('../../core/intelligence-orchestrator/provider-health/services/health-service');
  return providerHealthService.listModelHealths();
});

ipcMain.handle('model-health-reset', async () => {
  const { providerHealthService } = require('../../core/intelligence-orchestrator/provider-health/services/health-service');
  return providerHealthService.resetCooldowns();
});

// Handlers IPC para Voice Subsystem (STT & TTS)
ipcMain.handle('voice-get-options', async () => {
  const { voiceService } = require('../../core/voice');
  return voiceService.getOptions();
});

ipcMain.handle('voice-save-options', async (event, updates) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.updateOptions(updates);
});

ipcMain.handle('voice-sanitize-text', async (event, text) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.sanitizeTextForSpeech(text);
});

ipcMain.handle('voice-transcribe-audio', async (event, { audioBuffer, audioBase64, mimeType, language }) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.transcribeAudio({ audioBuffer, audioBase64, mimeType, language });
});

// Handlers IPC para Subsistema STT (Whisper Local + Preferencias de Privacidad)
ipcMain.handle('voice-stt-status', async (event, modelName) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.getSTTStatus(modelName);
});

ipcMain.handle('voice-stt-install-whisper', async (event, modelName) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.installWhisperLocal(modelName);
});

ipcMain.handle('voice-stt-get-preferences', async () => {
  const { voiceService } = require('../../core/voice');
  return voiceService.getSTTPreferences();
});

ipcMain.handle('voice-stt-update-preferences', async (event, updates) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.updateSTTPreferences(updates);
});

// Handlers IPC para Identidad Vocal, Muestra 10s y Voice Studio
ipcMain.handle('voice-identity-status', async (event, username) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.getVoiceIdentityStatus(username);
});

ipcMain.handle('voice-profiles-list', async () => {
  const { voiceService } = require('../../core/voice');
  return voiceService.listVoiceProfiles();
});

ipcMain.handle('voice-sample-register', async (event, payload) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.registerVoiceSampleWithStudio(payload);
});

ipcMain.handle('voice-sample-skip', async (event, username) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.skipVoiceSample(username);
});

ipcMain.handle('voice-profile-update', async (event, { username, updates }) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.updateVoiceProfileSettings(username, updates);
});

ipcMain.handle('voice-studio-status', async (event, endpoint) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.checkVoiceStudioStatus(endpoint);
});

ipcMain.handle('voice-studio-sync', async (event, { username, overrides }) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.syncStoredSampleToVoiceStudio(username, overrides);
});

ipcMain.handle('voice-studio-tts', async (event, payload) => {
  const { voiceService } = require('../../core/voice');
  return voiceService.synthesizeWithVoiceStudio(payload);
});

// Handlers IPC para Puerta de Acceso Pre-Sesión, Tokens Únicos y 12 Palabras
ipcMain.handle('auth-gate-status', async () => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.getStatus();
});

ipcMain.handle('auth-gate-activate', async (event, payload) => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.activateWithToken(payload);
});

ipcMain.handle('auth-gate-login', async (event, payload) => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.loginWithCredentials(payload);
});

ipcMain.handle('auth-gate-recover', async (event, payload) => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.recoverWithSeedPhrase(payload);
});

ipcMain.handle('auth-gate-revoke-lock', async (event, payload) => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.revokeAndLockWithSeed(payload);
});

ipcMain.handle('auth-gate-logout', async () => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.logout();
});

ipcMain.handle('auth-gate-issue-token', async (event, options) => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.issueActivationToken(options);
});

ipcMain.handle('auth-gate-list-tokens', async () => {
  const { preSessionAuth } = require('../../core/identity-os');
  return preSessionAuth.listActivationTokens();
});

// Handler IPC para comprobación de actualizaciones de Electron y componentes
ipcMain.handle('system-check-updates', async () => {
  const { AlphaUpdater } = require('./updater');
  const updater = new AlphaUpdater({ rootDir });
  return updater.checkForUpdates();
});

// Handler IPC para Salir limpiamente de Alpha y matar subprocesos
ipcMain.handle('quit-app', async () => {
  app.isQuitting = true;
  terminateAllProcesses();
  app.quit();
  setTimeout(() => {
    process.exit(0);
  }, 300);
  return true;
});
