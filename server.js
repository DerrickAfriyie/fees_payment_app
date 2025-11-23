const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db_config');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '.'))); // Serve static files from current directory

// --- API Endpoints ---

// Get all students
app.get('/api/students', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM students');
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Add a student
app.post('/api/students', async (req, res) => {
    const { name, class: className, parent, contact } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO students (name, class_name, parent_name, contact_number) VALUES (?, ?, ?, ?)',
            [name, className, parent, contact]
        );
        res.json({ id: result.insertId, message: 'Student added' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Update a student
app.put('/api/students/:id', async (req, res) => {
    const { name, class: className, parent, contact } = req.body;
    const { id } = req.params;
    try {
        await db.query(
            'UPDATE students SET name = ?, class_name = ?, parent_name = ?, contact_number = ? WHERE id = ?',
            [name, className, parent, contact, id]
        );
        res.json({ message: 'Student updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Delete a student
app.delete('/api/students/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM students WHERE id = ?', [id]);
        res.json({ message: 'Student deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Get transactions
app.get('/api/transactions', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.*, s.name as studentName 
            FROM transactions t 
            JOIN students s ON t.student_id = s.id 
            ORDER BY t.transaction_date DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Add transaction
app.post('/api/transactions', async (req, res) => {
    const { studentId, amount, type } = req.body;
    try {
        // Start transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Insert transaction
            const [result] = await connection.query(
                'INSERT INTO transactions (student_id, amount, payment_type) VALUES (?, ?, ?)',
                [studentId, amount, type]
            );

            // Update student balance
            await connection.query(
                'UPDATE students SET balance = balance + ? WHERE id = ?',
                [amount, studentId]
            );

            await connection.commit();
            res.json({ id: result.insertId, message: 'Transaction recorded' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
