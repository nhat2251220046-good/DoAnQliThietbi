import { Sequelize } from 'sequelize';
import { appConfig } from './app.config.js';

const sequelize = new Sequelize(
  appConfig.db.name,
  appConfig.db.user,
  appConfig.db.pass,
  {
    host: appConfig.db.host,
    port: appConfig.db.port,
    dialect: 'mysql',
    logging: appConfig.db.logging ? console.log : false,
    timezone: '+07:00',
    dialectOptions: {
      charset: 'utf8mb4',
      dateStrings: true,
      typeCast: true,
    },
    define: {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    pool: {
      max: 15,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

export const connectDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log(`[Database] Kết nối MySQL (${appConfig.db.name}) thành công!`);
  } catch (error) {
    console.error('[Database] Không thể kết nối tới cơ sở dữ liệu MySQL:', error.message);
    throw error;
  }
};

export default sequelize;

