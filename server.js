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
    password: 'sua_senha',
    database: 'sistema_financeiro'
});

db.connect((err) => {
    if (err) {
        console.error('Erro ao conectar ao MySQL:', err);
        return;
    }
    console.log('Conectado ao MySQL');
});

// ============ ROTAS DE USUÁRIO ============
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
                res.json({ 
                    success: true, 
                    usuario: results[0],
                    message: 'Login realizado com sucesso!'
                });
            } else {
                res.json({ 
                    success: false, 
                    message: 'Email ou senha inválidos' 
                });
            }
        }
    );
});

app.post('/usuario', (req, res) => {
    const { nome, email, senha } = req.body;
    
    // Verificar se email já existe
    db.query(
        'SELECT id FROM usuarios WHERE email = ?',
        [email],
        (err, results) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (results.length > 0) {
                res.json({ 
                    success: false, 
                    message: 'Este email já está cadastrado!' 
                });
                return;
            }
            
            // Inserir novo usuário
            db.query(
                'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
                [nome, email, senha],
                (err, result) => {
                    if (err) {
                        res.status(500).json({ error: err.message });
                        return;
                    }
                    
                    res.json({ 
                        success: true, 
                        id: result.insertId,
                        message: 'Usuário cadastrado com sucesso!'
                    });
                }
            );
        }
    );
});

// ============ ROTAS DE CONTAS ============

// Listar todas as contas de um usuário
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

// Criar nova conta
app.post('/contas', (req, res) => {
    const { descricao, valor, tipo, usuario_id } = req.body;
    
    // Validar dados
    if (!descricao || !valor || !tipo || !usuario_id) {
        res.json({ 
            success: false, 
            message: 'Todos os campos são obrigatórios!' 
        });
        return;
    }
    
    if (valor <= 0) {
        res.json({ 
            success: false, 
            message: 'O valor deve ser maior que zero!' 
        });
        return;
    }
    
    db.query(
        'INSERT INTO contas (descricao, valor, tipo, usuario_id) VALUES (?, ?, ?, ?)',
        [descricao, valor, tipo, usuario_id],
        (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({ 
                success: true, 
                id: result.insertId,
                message: 'Conta cadastrada com sucesso!'
            });
        }
    );
});

// Excluir conta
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
            
            res.json({ 
                success: true, 
                message: 'Conta excluída com sucesso!'
            });
        }
    );
});

// ============ ROTAS DE RELATÓRIOS ============

// Resumo financeiro (totais)
app.get('/resumo/:usuario_id', (req, res) => {
    const usuarioId = req.params.usuario_id;
    
    const query = `
        SELECT 
            SUM(CASE WHEN tipo = 'pagar' THEN valor ELSE 0 END) as total_pagar,
            SUM(CASE WHEN tipo = 'receber' THEN valor ELSE 0 END) as total_receber,
            COUNT(CASE WHEN tipo = 'pagar' THEN 1 END) as qtd_pagar,
            COUNT(CASE WHEN tipo = 'receber' THEN 1 END) as qtd_receber
        FROM contas 
        WHERE usuario_id = ?
    `;
    
    db.query(query, [usuarioId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const resumo = results[0];
        const totalPagar = parseFloat(resumo.total_pagar || 0);
        const totalReceber = parseFloat(resumo.total_receber || 0);
        
        res.json({
            total_pagar: totalPagar,
            total_receber: totalReceber,
            saldo: totalReceber - totalPagar,
            qtd_pagar: resumo.qtd_pagar || 0,
            qtd_receber: resumo.qtd_receber || 0
        });
    });
});

// Contas do mês atual
app.get('/contas-mes/:usuario_id', (req, res) => {
    const usuarioId = req.params.usuario_id;
    
    db.query(
        `SELECT * FROM contas 
         WHERE usuario_id = ? 
         ORDER BY tipo, valor DESC 
         LIMIT 10`,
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

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});