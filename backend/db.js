require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool(
    process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL}
    : {
        host: process.env.PGHOST,
        port: process.env.PGPORT,
        database: process.env.PGDATABASE,
        user: process.env.PGUSER,
    }
);

module.exports = pool;