const { app, BrowserWindow } = require('electron');

function createWindow () {
  // Tạo cửa sổ game
  const win = new BrowserWindow({
    width: 1000, // Chiều rộng mặc định
    height: 700, // Chiều cao mặc định
    resizable: false, // Khóa kích thước, không cho người chơi kéo giãn làm hỏng layout
    autoHideMenuBar: true, // Giấu thanh menu (File, Edit, View...) cho giống game thật
    webPreferences: {
      nodeIntegration: true
    }
  });

  // Tải file index.html của bạn vào cửa sổ này
  win.loadFile('index.html'); 
}

// Khi Electron khởi động xong thì mở cửa sổ
app.whenReady().then(createWindow);

// Thoát hoàn toàn ứng dụng khi đóng cửa sổ (áp dụng cho Windows)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});