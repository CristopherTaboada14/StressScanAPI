const sql = require("mssql");
require("dotenv").config();

const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    server: process.env.DB_SERVER,
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    options: {
        encrypt: true,
        trustServerCertificate: false
    }
};

let pool;

async function getPool() {
    if (!pool) {
        pool = await sql.connect(dbConfig);
        console.log("✅ Conectado a SQL Server (Azure)");
    }
    return pool;
}

module.exports = { sql, getPool };
