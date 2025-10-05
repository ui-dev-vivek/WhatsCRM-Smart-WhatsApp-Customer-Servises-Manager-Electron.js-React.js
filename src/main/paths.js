import { app } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !app.isPackaged;

// Use app.getPath('userData') which is the standard place for app data
const userDataPath = app.getPath('userData');

// Define paths for different parts of the application
export const paths = {
  // Path to the SQLite database
  database: path.join(userDataPath, 'whatsapp-crm.db'),

  // Path for whatsapp-web.js session data
  session: path.join(userDataPath, 'wwebjs_auth'),

  // Path to the root of the application, handles packaged vs. dev environments
  appRoot: isDev
    ? path.join(__dirname, '..', '..') // In dev, go up to the project root
    : path.dirname(app.getPath('exe')), // In prod, the directory of the executable

  // Path to the assets directory in the renderer
  rendererAssets: isDev
    ? path.join(__dirname, '..', 'renderer', 'assets')
    : path.join(process.resourcesPath, 'renderer', 'assets'),

  // Path to the preload script
  preload: path.join(__dirname, 'preload.js'),

  // Path to the renderer's index.html
  rendererHtml: isDev
    ? 'http://localhost:3000' // Vite dev server URL
    : `file://${path.join(__dirname, '..', '..', 'dist', 'index.html')}`,
};
