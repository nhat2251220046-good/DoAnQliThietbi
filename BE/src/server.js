import app from './app.js';
import { appConfig } from './config/app.config.js';
import { connectDatabase } from './config/database.js';
import './models/index.js';

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(appConfig.port, () => {
      console.log('==============================================================');
      console.log(' HỆ THỐNG QUẢN LÝ THIẾT BỊ, VẬT TƯ TRƯỜNG HỌC - BACKEND API');
      console.log(` Server đang chạy tại: http://localhost:${appConfig.port}`);
      console.log(` Tiền tố RESTful API : http://localhost:${appConfig.port}${appConfig.apiPrefix}`);
      console.log(` Môi trường          : ${appConfig.env}`);
      console.log('==============================================================');
    });
  } catch (error) {
    console.error('[Server] Khởi động máy chủ thất bại:', error.message);
    process.exit(1);
  }
};

startServer();

