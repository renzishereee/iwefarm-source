import { Sequelize } from 'sequelize'
import dotenv from 'dotenv'

dotenv.config()

export const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: false,
    timezone: process.env.DB_TIMEZONE || '+00:00',
    dialectOptions: { timezone: process.env.DB_TIMEZONE || '+00:00' },
    pool: {
      max: Number(process.env.DB_POOL_MAX) || 25,
      min: Number(process.env.DB_POOL_MIN) || 2,
      acquire: Number(process.env.DB_POOL_ACQUIRE) || 60000,
      idle: Number(process.env.DB_POOL_IDLE) || 10000,
      evict: 10000,
    },
  }
)
