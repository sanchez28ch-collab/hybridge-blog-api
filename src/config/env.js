'use strict';
require('dotenv').config();

function loadEnv(env = process.env) {
  const mode = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(mode)) throw new Error('NODE_ENV inválido');
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválido');
  const databaseUrl = mode === 'test' ? env.DATABASE_URL_TEST : env.DATABASE_URL;
  if (!databaseUrl) throw new Error('Falta URL de PostgreSQL');
  const parsed = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) throw new Error('Se requiere PostgreSQL');
  if (mode === 'production' || env.DB_SSL === 'true') {
    if (['sslmode','sslcert','sslkey','sslrootcert'].some(key => parsed.searchParams.has(key))) {
      throw new Error('Quite parámetros SSL de DATABASE_URL; TLS se configura en database.js');
    }
  }
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) throw new Error('JWT_SECRET requiere al menos 32 bytes');
  return { mode, port, databaseUrl, jwtSecret: env.JWT_SECRET,
    signupEnabled: env.SIGNUP_ENABLED !== 'false', trustProxy: env.TRUST_PROXY === 'true' };
}
module.exports = {loadEnv};
