'use strict';
require('dotenv').config();

/** La aplicación y Sequelize CLI usan exactamente la misma configuración. */
function config(variable, production = false) {
  const ssl = production || process.env.DB_SSL === 'true';
  return {
    use_env_variable: variable,
    dialect: 'postgres',
    logging: false,
    pool: { max: 5, min: 0, acquire: 15000, idle: 10000 },
    dialectOptions: ssl ? {
      ssl: {
        rejectUnauthorized: true,
        ...(process.env.DB_SSL_CA ? {ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n')} : {})
      }
    } : {}
  };
}
module.exports = {
  development: config('DATABASE_URL'),
  test: config('DATABASE_URL_TEST'),
  production: config('DATABASE_URL', true)
};
