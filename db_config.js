const mysql = require('mysql2');

// Create a connection pool
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Default XAMPP/MySQL user
    password: '9090', // Default XAMPP/MySQL password (empty)
    database: 'school_fees_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool.promise();
