// Load environment variables from .env file
require('dotenv').config();

// Import the 'Pool' object from the 'pg' library
const { Pool } = require('pg');

// Create a new pool instance with database connection details
// The pool will use the environment variables to connect
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// Export the pool object so it can be used in other parts of our application
module.exports = pool;
