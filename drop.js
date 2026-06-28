require('dotenv').config();
const { pool } = require('./db');

async function dropUsers() {
  try {
    await pool.query('DROP TABLE IF EXISTS users CASCADE;');
    console.log('Users table dropped');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

dropUsers();
