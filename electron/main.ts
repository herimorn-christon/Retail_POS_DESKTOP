import { app, BrowserWindow, Menu, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { DatabaseService } from './database/DatabaseService';
import { setupIpcHandlers } from './ipc/handlers';

const isDevelopment = process.env.NODE_ENV === 'development';

let mainWindow: BrowserWindow;
let databaseService: DatabaseService;

function createWindow(): void {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    titleBarStyle: 'default',
    show: false,
  });

  // Load the app
  if (isDevelopment) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null as any;
  });
}

// Initialize database and IPC handlers
async function initializeApp() {
  try {
    console.log('Initializing database...');
    databaseService = new DatabaseService();
    await databaseService.initialize();
    setupIpcHandlers(databaseService);
    
    // Setup automation timers
    setupAutomationTimers();
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    dialog.showErrorBox('Database Error', `Failed to initialize database: ${error.message}`);
  }
}

function setupAutomationTimers() {
  // Run automation rules every hour
  setInterval(async () => {
    try {
      await databaseService.executeAutomationRules();
    } catch (error) {
      console.error('Error executing automation rules:', error);
    }
  }, 60 * 60 * 1000); // 1 hour

  // Auto backup every 24 hours
  setInterval(async () => {
    try {
      await databaseService.autoBackupDatabase();
    } catch (error) {
      console.error('Error in auto backup:', error);
    }
  }, 24 * 60 * 60 * 1000); // 24 hours

  // Generate daily reports at 6 PM
  const now = new Date();
  const sixPM = new Date();
  sixPM.setHours(18, 0, 0, 0);
  
  if (now > sixPM) {
    sixPM.setDate(sixPM.getDate() + 1);
  }
  
  const timeUntilSixPM = sixPM.getTime() - now.getTime();
  
  setTimeout(() => {
    databaseService.autoGenerateReports();
    
    // Then repeat every 24 hours
    setInterval(() => {
      databaseService.autoGenerateReports();
    }, 24 * 60 * 60 * 1000);
  }, timeUntilSixPM);

  // Check for auto reorder every 6 hours
  setInterval(async () => {
    try {
      await databaseService.autoReorderProducts();
    } catch (error) {
      console.error('Error in auto reorder check:', error);
    }
  }, 6 * 60 * 60 * 1000); // 6 hours
}

// App event listeners
app.whenReady().then(() => {
  createWindow();
  initializeApp();
  
  // Set application menu
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Sale',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/pos');
          }
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/settings');
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Dashboard',
          accelerator: 'CmdOrCtrl+1',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/');
          }
        },
        {
          label: 'POS',
          accelerator: 'CmdOrCtrl+2',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/pos');
          }
        },
        {
          label: 'Inventory',
          accelerator: 'CmdOrCtrl+3',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/inventory');
          }
        },
        {
          label: 'Sales',
          accelerator: 'CmdOrCtrl+4',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/sales');
          }
        },
        {
          label: 'Analytics',
          accelerator: 'CmdOrCtrl+5',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/analytics');
          }
        },
        {
          label: 'Reports',
          accelerator: 'CmdOrCtrl+6',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/reports');
          }
        }
      ]
    },
    {
      label: 'Tools',
      submenu: [
        {
          label: 'Backup Database',
          click: async () => {
            const result = await dialog.showSaveDialog(mainWindow, {
              defaultPath: `backup-${new Date().toISOString().split('T')[0]}.db`,
              filters: [{ name: 'Database files', extensions: ['db'] }]
            });
            
            if (!result.canceled && result.filePath) {
              mainWindow.webContents.send('backup-database', result.filePath);
            }
          }
        },
        {
          label: 'Import Data',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow, {
              filters: [
                { name: 'CSV files', extensions: ['csv'] },
                { name: 'JSON files', extensions: ['json'] }
              ]
            });
            
            if (!result.canceled && result.filePaths.length > 0) {
              mainWindow.webContents.send('import-data', result.filePaths[0]);
            }
          }
        },
        { type: 'separator' },
        {
          label: 'Run Automation Rules',
          click: async () => {
            try {
              await databaseService.executeAutomationRules();
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'Automation',
                message: 'Automation rules executed successfully!'
              });
            } catch (error) {
              const errorMessage = (error instanceof Error) ? error.message : String(error);
              dialog.showErrorBox('Automation Error', `Failed to execute automation rules: ${errorMessage}`);
            }
          }
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template as any));

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  if (databaseService) {
    try {
      await databaseService.close();
    } catch (error) {
      console.error('Error closing database:', error);
    }
  }
});

// Security - Fixed TypeScript errors
app.on('web-contents-created', (event, contents) => {
  contents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });
});