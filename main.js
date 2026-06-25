const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');

const ROOT = __dirname;
const ensureDir = async (dir) => fs.mkdir(path.join(ROOT, dir), { recursive: true });

async function ensureWorkspace() {
  await Promise.all(['assets/molduras', 'assets/icones', 'assets/logos', 'projects', 'exports', 'settings'].map(ensureDir));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1180,
    minHeight: 760,
    title: 'Photo Frame Studio',
    backgroundColor: '#f7f8fb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(async () => {
  await ensureWorkspace();
  createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

const readJson = async (file, fallback) => {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
};

ipcMain.handle('dialog:openImages', async (_event, options = {}) => {
  const result = await dialog.showOpenDialog({
    properties: options.multi ? ['openFile', 'multiSelections'] : ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('frames:list', async () => {
  const frameDir = path.join(ROOT, 'assets', 'molduras');
  const files = await fs.readdir(frameDir, { withFileTypes: true });
  return Promise.all(files
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.png'))
    .map(async (entry) => {
      const pngPath = path.join(frameDir, entry.name);
      const configPath = pngPath.replace(/\.png$/i, '.frame');
      const config = await readJson(configPath, null);
      return { name: entry.name, path: pngPath, config };
    }));
});

ipcMain.handle('frames:saveConfig', async (_event, payload) => {
  const target = path.join(ROOT, 'assets', 'molduras', `${path.parse(payload.name).name}.frame`);
  await fs.writeFile(target, JSON.stringify(payload.config, null, 2));
  return target;
});

ipcMain.handle('project:save', async (_event, payload) => {
  const file = payload.filePath || path.join(ROOT, 'projects', `${payload.name || 'projeto'}.pfs.json`);
  await fs.writeFile(file, JSON.stringify(payload.project, null, 2));
  return file;
});

ipcMain.handle('project:open', async () => {
  const result = await dialog.showOpenDialog({ filters: [{ name: 'Photo Frame Studio', extensions: ['json'] }], properties: ['openFile'] });
  if (result.canceled) return null;
  return { filePath: result.filePaths[0], project: await readJson(result.filePaths[0], null) };
});

ipcMain.handle('settings:load', () => readJson(path.join(ROOT, 'settings', 'config.json'), {}));
ipcMain.handle('settings:save', async (_event, settings) => {
  const file = path.join(ROOT, 'settings', 'config.json');
  await fs.writeFile(file, JSON.stringify(settings, null, 2));
  return file;
});

ipcMain.handle('export:writeDataUrl', async (_event, payload) => {
  const ext = payload.type === 'image/jpeg' ? 'jpg' : 'png';
  const file = path.join(ROOT, 'exports', `${payload.name || 'photo-frame-studio'}-${Date.now()}.${ext}`);
  const data = payload.dataUrl.replace(/^data:image\/(png|jpeg);base64,/, '');
  await fs.writeFile(file, Buffer.from(data, 'base64'));
  return file;
});

ipcMain.handle('shell:showItem', (_event, filePath) => shell.showItemInFolder(filePath));
