import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { appConfig } from './config/app.config.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware.js';
import ApiResponse from './utils/apiResponse.js';

const app = express();

// Bảo mật HTTP Headers
app.use(helmet());

// Cấu hình CORS
app.use(
  cors({
    origin: appConfig.corsOrigin === '*' ? '*' : appConfig.corsOrigin.split(','),
    credentials: true,
  })
);

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging HTTP requests
if (appConfig.env !== 'test') {
  app.use(morgan('dev'));
}

// Root Welcome Endpoint
app.get('/', (req, res) => {
  return ApiResponse.success(res, {
    message: 'Chào mừng đến với Hệ thống Quản lý Thiết bị, Vật tư Trường học (Enterprise RESTful API)',
    data: {
      apiBase: appConfig.apiPrefix,
      healthCheck: `${appConfig.apiPrefix}/health`,
      environment: appConfig.env,
    },
  });
});

// Nạp toàn bộ Routes với tiền tố /api/v1
app.use(appConfig.apiPrefix, apiRoutes);

// Bắt lỗi 404 & Global Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

