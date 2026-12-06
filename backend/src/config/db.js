"use strict";

require("dotenv").config();
const { Pool } = require("pg");

const ssl = process.env.PG_SSL === "true" ? { rejectUnauthorized: false } : false;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl,
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

pool.on("error", (error) => {
  console.error("Erreur inattendue du pool PostgreSQL :", error);
});

module.exports = pool;
