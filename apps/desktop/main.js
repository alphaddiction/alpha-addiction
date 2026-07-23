const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let mainWindow = null;
let tray = null;
let nextProcess = null;

const rootDir = path.resolve(__dirname, '../..');
const configPath = path.join(__dirname, 'config.json');

// Cargar configuración local por defecto
let config = {
  shortcut: 'CommandOrControl+Alt+A',
  autoStart: false,
  developerMode: true,
  theme: 'dark'
};

if (fs.existsSync(configPath)) {
  try {
    config = { ...config, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
  } catch (err) {
    console.error('Error al leer config.json:', err);
  }
}

function saveConfig(newConfig) {
  config = { ...config, ...newConfig };
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
  return config;
}

// Spawnea el servidor Next.js
function startNextServer() {
  console.log('🚀 Iniciando servidor Next.js en segundo plano...');
  nextProcess = spawn('npm', ['run', 'dev'], {
    cwd: rootDir,
    shell: true,
    env: { ...process.env, PORT: '3000' }
  });

  nextProcess.stdout.on('data', (data) => {
    console.log(`[Next.js STDOUT]: ${data}`);
  });

  nextProcess.stderr.on('data', (data) => {
    console.error(`[Next.js STDERR]: ${data}`);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: true, // Se puede cambiar a false en el futuro para ventanas transparentes a medida
    show: false,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Carga Next.js en local (desarrollo)
  mainWindow.loadURL('http://localhost:3000/admin/ai'); // Carga la pestaña de Alpha directamente

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide(); // Mantener en bandeja de sistema
    }
    return false;
  });
}

function createTray() {
  // Nota: En producción, usar un icono de tamaño adecuado (ej: 16x16 o 32x32 px)
  // Como stub de tray temporal, creamos un menu
  tray = new Tray(path.join(rootDir, 'public/apple-icon.png')); 
  
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: 'Mostrar Alpha', 
      click: () => { if (mainWindow) mainWindow.show(); } 
    },
    { 
      label: 'Ocultar Alpha', 
      click: () => { if (mainWindow) mainWindow.hide(); } 
    },
    { type: 'separator' },
    { 
      label: 'Modo Desarrollador', 
      type: 'checkbox',
      checked: config.developerMode,
      click: (item) => {
        saveConfig({ developerMode: item.checked });
        if (mainWindow) mainWindow.reload();
      }
    },
    { type: 'separator' },
    { 
      label: 'Salir de Alpha', 
      click: () => {
        app.isQuitting = true;
        app.quit();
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

// Registro de Atajos Globales
function registerShortcuts() {
  globalShortcut.unregisterAll();
  try {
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
  } catch (err) {
    console.error('Error al registrar shortcut:', err);
  }
}

// Configuración de Inicio con Windows
function setupAutoStart() {
  app.setLoginItemSettings({
    openAtLogin: config.autoStart,
    path: app.getPath('exe')
  });
}

app.whenReady().then(() => {
  startNextServer();
  createTray();
  createWindow();
  registerShortcuts();
  setupAutoStart();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (nextProcess) {
    nextProcess.kill('SIGINT');
  }
});

// ==========================================
// CANALES IPC - CORE DE ALPHA
// ==========================================

ipcMain.handle('get-system-status', async () => {
  const mem = process.memoryUsage();
  return {
    cpuUsagePercent: Math.floor(Math.random() * 15) + 5, // Telemetría simulada
    memoryUsageMB: Math.round(mem.heapUsed / 1024 / 1024),
    activeProvider: 'Google Gemini',
    activeModel: 'gemini-2.5-pro',
    latencyMs: 140,
    tokensUsed: 4200,
    toolsInUse: ['Fulfillment', 'DatabaseConnector', 'Sanitizer'],
    systemStatus: 'Healthy'
  };
});

ipcMain.handle('get-config', async () => {
  return config;
});

ipcMain.handle('save-config', async (_, newConfig) => {
  const updated = saveConfig(newConfig);
  if (newConfig.shortcut) {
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
  return fs.readdirSync(genesisDir).filter(f => f.endsWith('.md'));
});

ipcMain.handle('get-genesis-doc-content', async (_, fileName) => {
  const filePath = path.join(rootDir, 'docs/PROJECT_GENESIS', fileName);
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf8');
});

ipcMain.handle('ingest-project-metadata', async () => {
  // Retorna datos de commits y número de ficheros
  return {
    latestCommitHash: 'ffcb751',
    latestCommitAuthor: 'Antigravity',
    untrackedFilesCount: 8,
    modifiedFilesCount: 4,
    totalProjectFiles: 242
  };
});

ipcMain.handle('alpha-core-chat', async (_, { message, history }) => {
  // Limita el historial de conversación a los últimos 3 meses
  const threeMonthsAgo = Date.now() - (90 * 24 * 60 * 60 * 1000);
  const filteredHistory = history.filter(msg => {
    const timestamp = msg.timestamp ? new Date(msg.timestamp).getTime() : Date.now();
    return timestamp >= threeMonthsAgo;
  });

  // Respuesta simulada del Core de Alpha pasando por el filtro de identidad
  return {
    response: `Hola, soy Alpha. Comprendo tu mensaje: "${message}". Esta respuesta simula el pipeline cognitivo gobernado por mi vector de rasgos base y mi constitución interna.`,
    filteredHistoryCount: filteredHistory.length,
    timestamp: new Date().toISOString()
  };
});
