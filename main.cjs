const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 700,
    minHeight: 550,
    title: 'DODGEM',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    // Tùy chỉnh giao diện cửa sổ
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    icon: path.join(__dirname, 'icon.png'), // nếu có icon
  });

  // Load file index.html của game
  win.loadFile('index.html');

  // Mở DevTools khi dev (xóa dòng này khi build release)
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  // macOS: tạo lại cửa sổ khi click icon dock
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Tắt app khi đóng tất cả cửa sổ (Windows & Linux)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
