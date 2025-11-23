const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    try {
        // Connect to MySQL server (without specifying database)
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '9090'
        });

        console.log('Connected to MySQL server.');

        // Read SQL file
        const sql = fs.readFileSync(path.join(__dirname, 'database_schema.sql'), 'utf8');
        const statements = sql.split(';').filter(stmt => stmt.trim());

        for (let statement of statements) {
            if (statement.trim()) {
                await connection.query(statement);
                console.log('Executed SQL statement.');
            }
        }

        console.log('Database setup complete!');
        await connection.end();
    } catch (err) {
        console.error('Error setting up database:', err);
    }
}

setupDatabase();
