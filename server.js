const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bodyParser = require('body-parser');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Conexão com MySQL
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'financeiro'
});

db.connect((err) => {
    if (err) {
        console.error('Erro ao conectar ao MySQL:', err);
        return;
    }
    console.log('Conectado ao MySQL');
});

// Rotas de autenticação
app.post('/login', (req, res) => {
    const { email, senha } = req.body;
    
    db.query(
        'SELECT id, nome, email FROM usuarios WHERE email = ? AND senha = ?',
        [email, senha],
        (err, results) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (results.length > 0) {
                res.json({ success: true, usuario: results[0] });
            } else {
                res.json({ success: false, message: 'Email ou senha inválidos' });
            }
        }
    );
});

app.post('/usuario', (req, res) => {
    const { nome, email, senha } = req.body;
    
    db.query(
        'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
        [nome, email, senha],
        (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({ success: true, id: result.insertId });
        }
    );
});

// Rotas de contas
app.get('/contas', (req, res) => {
    const usuarioId = req.query.usuario_id;
    
    db.query(
        'SELECT * FROM contas WHERE usuario_id = ? ORDER BY id DESC',
        [usuarioId],
        (err, results) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json(results);
        }
    );
});

app.post('/contas', (req, res) => {
    const { descricao, valor, tipo, usuario_id } = req.body;
    
    db.query(
        'INSERT INTO contas (descricao, valor, tipo, usuario_id) VALUES (?, ?, ?, ?)',
        [descricao, valor, tipo, usuario_id],
        (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({ success: true, id: result.insertId });
        }
    );
});

app.delete('/contas/:id', (req, res) => {
    const id = req.params.id;
    
    db.query(
        'DELETE FROM contas WHERE id = ?',
        [id],
        (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({ success: true });
        }
    );
});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});