// ==========================================================================
// 1. IMPORTAÇÕES E CONFIGURAÇÕES INICIAIS
// ==========================================================================
const express = require('express');
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');
const multer = require('multer');
const axios = require('axios'); // Biblioteca para requisições HTTP (AbacatePay)
const db = require('./db.js');  // Conexão com o Banco de Dados

const app = express();
const port = 3000;

// Configuração de Middlewares (Processamento de dados)
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); 
app.use(express.static(path.join(__dirname, 'public'))); // Pasta de arquivos estáticos

// Configuração da Sessão (Login)
app.use(session({
    secret: 'pop-divas-shop-secret-key-2025', 
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Mude para true se estiver usando HTTPS
}));

// Configuração do Multer (Upload de Imagens)
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/img/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage: storage });

// ==========================================================================
// 2. MIDDLEWARES DE SEGURANÇA (PROTEÇÃO DE ROTAS)
// ==========================================================================
const checkAdmin = (req, res, next) => {
    if (req.session.userId && (req.session.categoria === 'adm' || req.session.categoria === 'admin')) {
        next();
    } else {
        res.status(403).send('<h1>Acesso Negado</h1><p>Você não tem permissão de administrador.</p><a href="/">Voltar</a>');
    }
};

const checkLogin = (req, res, next) => {
    if (req.session.userId) {
        next();
    } else {
        res.redirect('/login.html');
    }
};

// ==========================================================================
// 3. ROTAS DE PÁGINAS HTML (FRONT-END)
// ==========================================================================

// --- Área Pública ---
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'Pop Divas Shop.html')));
app.get('/produto/:id', (req, res) => res.sendFile(path.join(__dirname, 'public', 'produto-template.html')));
app.get('/artista/:id', (req, res) => res.sendFile(path.join(__dirname, 'public', 'artista-template.html')));
app.get('/carrinho', (req, res) => res.sendFile(path.join(__dirname, 'public', 'carrinho.html')));
app.get('/sobre', (req, res) => res.sendFile(path.join(__dirname, 'public', 'sobre.html')));

// --- Área do Cliente (Logado) ---
app.get('/meu-perfil', checkLogin, (req, res) => res.sendFile(path.join(__dirname, 'public', 'meu-perfil.html')));
app.get('/painel', checkLogin, (req, res) => res.sendFile(path.join(__dirname, 'public', 'painel.html')));
app.get('/confirmacao', checkLogin, (req, res) => res.sendFile(path.join(__dirname, 'public', 'confirmacao.html')));

// ==========================================================================
// 4. ROTAS DE AUTENTICAÇÃO (LOGIN/CADASTRO)
// ==========================================================================

// Cadastro de Usuário
app.post('/cadastrar', async (req, res) => {
    const { nome, email, telefone, cpf, cep, data_nascimento, endereco, senha } = req.body;
    try {
        const [existe] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
        if (existe.length > 0) {
            return res.status(400).json({ success: false, message: "Este e-mail já está cadastrado." });
        }

        const senhaHash = await bcrypt.hash(senha, 10);
        
        // Define 'default-avatar.png' como foto padrão
        const sql = "INSERT INTO users (nome, email, Telefone, cpf, cep, senha, data_nascimento, endereco, categoria, foto_perfil) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'user', 'default-avatar.png')";
        
        await db.query(sql, [nome, email, telefone, cpf || null, cep || null, senhaHash, data_nascimento, endereco]);
        
        res.status(201).json({ success: true, message: "Cadastro realizado com sucesso!" });

    } catch (error) {
        console.error("Erro cadastro:", error);
        res.status(500).json({ success: false, message: "Erro ao cadastrar. Tente novamente." });
    }
});

// Login
app.post('/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const sql = "SELECT * FROM users WHERE email = ?";
        const [results] = await db.query(sql, [email]);
        
        if (results.length === 0 || !(await bcrypt.compare(senha, results[0].senha))) {
            return res.status(401).json({ success: false, message: "Email ou senha incorretos." });
        }

        const usuario = results[0];
        // Salva dados na sessão
        req.session.userId = usuario.id;
        req.session.nome = usuario.nome;
        req.session.categoria = usuario.categoria ? usuario.categoria.toLowerCase() : 'user';
        
        // Define a URL de redirecionamento
        let redirectUrl = '/painel';
        if (req.session.categoria === 'adm' || req.session.categoria === 'admin') {
            redirectUrl = '/admin/dashboard';
        }

        res.json({ success: true, message: "Login realizado!", redirect: redirectUrl });

    } catch (error) { 
        console.error(error);
        res.status(500).json({ success: false, message: "Erro interno no servidor." }); 
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) { return res.redirect('/'); }
        res.clearCookie('connect.sid');
        res.redirect('/login.html');
    });
});

// Upload de Foto de Perfil
app.post('/upload-foto-perfil', checkLogin, upload.single('fotoPerfil'), async (req, res) => {
    if (!req.file) { return res.redirect('/meu-perfil'); }
    try {
        await db.query("UPDATE users SET foto_perfil = ? WHERE id = ?", [req.file.filename, req.session.userId]);
        res.redirect('/meu-perfil');
    } catch (error) { res.status(500).send("Erro ao salvar foto."); }
});

// ==========================================================================
// 5. ROTAS DE ADMINISTRAÇÃO (SERVE HTML E PROCESSA FORMULÁRIOS)
// ==========================================================================
const adminRouter = express.Router();

// Servir arquivos HTML do Admin
adminRouter.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'dashboard.html')));
adminRouter.get('/produtos', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'produtos.html')));
adminRouter.get('/produtos/adicionar', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'adicionar-produto.html')));
adminRouter.get('/produtos/editar/:id', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'editar-produto.html')));
adminRouter.get('/artistas', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'artistas.html')));
adminRouter.get('/clientes', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'clientes.html')));
adminRouter.get('/pedidos', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'pedidos.html')));
adminRouter.get('/relatorios', (req, res) => res.sendFile(path.join(__dirname, 'views', 'admin', 'relatorios.html')));

// --- ROTA: ADICIONAR PRODUTO (COM VALIDAÇÃO RÍGIDA DE NEGATIVOS) ---
adminRouter.post('/produtos/novo', upload.single('imagemProduto'), async (req, res) => {
    const { nome, versoes, descricao, preco, estoque, artista_id } = req.body;
    const img = req.file ? req.file.filename : null;
    
    // Converte e Valida
    const precoNum = parseFloat(preco);
    const estoqueNum = parseInt(estoque);

    // SE FOR NEGATIVO, BLOQUEIA.
    if (isNaN(precoNum) || precoNum < 0 || isNaN(estoqueNum) || estoqueNum < 0) {
        return res.status(400).json({ success: false, message: "ERRO CRÍTICO: O servidor recusou valores negativos!" });
    }

    try {
        await db.query("INSERT INTO produtos (nome, versoes, descricao, preco, estoque, artista_id, imagem_nomearquivo) VALUES (?, ?, ?, ?, ?, ?, ?)", [nome, versoes, descricao, preco, estoque, artista_id, img]);
        res.json({ success: true, message: "Produto adicionado com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Erro ao adicionar produto." });
    }
});

// --- ROTA: EDITAR PRODUTO (COM VALIDAÇÃO RÍGIDA DE NEGATIVOS) ---
adminRouter.post('/produtos/editar/:id', upload.single('imagemProduto'), async (req, res) => {
    const { id } = req.params;
    const { nome, versoes, descricao, preco, estoque, artista_id, imagem_antiga } = req.body;
    const img = req.file ? req.file.filename : imagem_antiga;
    
    const precoNum = parseFloat(preco);
    const estoqueNum = parseInt(estoque);

    // SE FOR NEGATIVO, BLOQUEIA.
    if (isNaN(precoNum) || precoNum < 0 || isNaN(estoqueNum) || estoqueNum < 0) {
        return res.status(400).json({ success: false, message: "ERRO CRÍTICO: O servidor recusou valores negativos!" });
    }

    try {
        await db.query(`UPDATE produtos SET nome=?, versoes=?, descricao=?, preco=?, estoque=?, artista_id=?, imagem_nomearquivo=? WHERE id=?`, [nome, versoes, descricao, preco, estoque, artista_id, img, id]);
        res.json({ success: true, message: "Edição salva com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Erro ao salvar edição." });
    }
});

// Aplica a proteção em todas as rotas /admin
app.use('/admin', checkAdmin, adminRouter);


// ==========================================================================
// 6. API (DADOS JSON, CHECKOUT E CRUD ADMIN)
// ==========================================================================
const apiRouter = express.Router();

// --- 6.1 Dados do Usuário Atual ---
apiRouter.get('/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Não autenticado.' });
    
    // Busca todos os dados necessários para o perfil, incluindo CEP
    const [r] = await db.query("SELECT nome, email, cpf, cep, foto_perfil, categoria, endereco, Telefone, data_nascimento FROM users WHERE id = ?", [req.session.userId]);
    
    if (r.length > 0) {
        if(r[0].data_nascimento) {
            r[0].nascimento_formatado = r[0].data_nascimento.toISOString().split('T')[0];
        }
        res.json(r[0]); 
    } else {
        res.status(404).json({ message: 'User não encontrado' });
    }
});

// --- 6.1.1 ATUALIZAR DADOS PESSOAIS ---
apiRouter.post('/me/update', checkLogin, async (req, res) => {
    const { nome, email, telefone, cep, data_nascimento, endereco } = req.body;
    try {
        const sql = `UPDATE users SET nome = ?, email = ?, Telefone = ?, cep = ?, data_nascimento = ?, endereco = ? WHERE id = ?`;
        await db.query(sql, [nome, email, telefone, cep, data_nascimento, endereco, req.session.userId]);
        req.session.nome = nome; // Atualiza sessão
        res.json({ message: "Dados atualizados com sucesso!" });
    } catch (error) {
        console.error("Erro ao atualizar perfil:", error);
        res.status(500).json({ message: "Erro ao atualizar dados." });
    }
});

// --- 6.2 CHECKOUT COM ABACATEPAY (COM PROTEÇÃO DE ESTOQUE) ---
apiRouter.post('/checkout', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Faça login.' });
    
    const { itens, total, pagamento } = req.body; 
    const ABACATE_API_KEY = "abc_dev_JTck02F3GEzyun640wmpurEF"; 

    if (!itens || itens.length === 0) return res.status(400).json({ message: "Carrinho vazio." });

    const connection = await db.getConnection(); 
    try {
        await connection.beginTransaction(); 

        // 1. VALIDAÇÃO DE ESTOQUE
        for (const item of itens) {
            const [produtoDb] = await connection.query("SELECT nome, estoque FROM produtos WHERE id = ?", [item.id]);
            
            if (produtoDb.length === 0) throw new Error(`Produto ID ${item.id} não existe.`);

            const estoqueAtual = produtoDb[0].estoque;
            const qtdSolicitada = parseInt(item.quantidade);

            if (estoqueAtual < qtdSolicitada) {
                // Se faltar estoque, lança erro e cancela tudo
                throw new Error(`O produto "${produtoDb[0].nome}" tem apenas ${estoqueAtual} un. disponíveis.`);
            }
        }

        // 2. Busca dados do cliente
        const [users] = await connection.query("SELECT nome, email, cpf, endereco, Telefone FROM users WHERE id = ?", [req.session.userId]);
        const cliente = users[0];
        const clienteTaxId = cliente.cpf ? cliente.cpf.replace(/\D/g, '') : '06426946005'; 

        // 3. Salva Pedido no Banco
        const [pedido] = await connection.query(
            "INSERT INTO pedidos (user_id, valor_total, forma_pagamento, endereco_entrega, status) VALUES (?, ?, ?, ?, 'Pendente')",
            [req.session.userId, total, pagamento || 'AbacatePay', cliente.endereco || "Padrão"]
        );
        const pedidoId = pedido.insertId;

        // 4. Salva Itens e BAIXA O ESTOQUE
        const produtosAbacate = [];
        for (const item of itens) {
            const preco = parseFloat(item.preco.replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
            
            await connection.query("INSERT INTO pedido_itens (pedido_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)", [pedidoId, item.id, item.quantidade, preco]);
            
            // Subtrai do estoque
            await connection.query("UPDATE produtos SET estoque = estoque - ? WHERE id = ?", [item.quantidade, item.id]);

            produtosAbacate.push({
                externalId: item.id.toString(),
                name: item.titulo,
                quantity: parseInt(item.quantidade),
                price: Math.round(preco * 100),
                description: "Produto Pop Divas Shop"
            });
        }

        // 5. Integração AbacatePay
        console.log("--> Criando cliente na AbacatePay...");
        let customerIdAbacate;
        try {
            const responseCustomer = await axios.post('https://api.abacatepay.com/v1/customer/create', {
                name: cliente.nome, email: cliente.email, cellphone: cliente.Telefone || "", taxId: clienteTaxId
            }, { headers: { 'Authorization': `Bearer ${ABACATE_API_KEY}` } });
            customerIdAbacate = responseCustomer.data.data.id;
        } catch (errCustomer) {
            throw new Error("Falha no cadastro do cliente na AbacatePay. Verifique o CPF.");
        }

        console.log("--> Gerando cobrança Pix...");
        const urlRetorno = `http://localhost:3000/painel`;
        
        const responseAbacate = await axios.post('https://api.abacatepay.com/v1/billing/create', {
            frequency: "ONE_TIME", methods: ["PIX"], products: produtosAbacate, returnUrl: urlRetorno, completionUrl: urlRetorno, customerId: customerIdAbacate
        }, { headers: { 'Authorization': `Bearer ${ABACATE_API_KEY}` } });

        await connection.commit(); 
        res.json({ message: "Sucesso", pedidoId, redirectUrl: responseAbacate.data.data.url });

    } catch (error) {
        await connection.rollback(); // Cancela tudo se der erro
        console.error("ERRO GERAL CHECKOUT:", error.message);
        res.status(500).json({ message: error.message });
    } finally {
        connection.release();
    }
});

// --- 6.3 Rotas de Listagem Pública ---
apiRouter.get('/artistas', async (req, res) => {
    const [r] = await db.query("SELECT id, nome FROM artistas ORDER BY nome ASC");
    res.json(r);
});
apiRouter.get('/artistas/:id', async (req, res) => {
    const [r] = await db.query("SELECT id, nome FROM artistas WHERE id = ?", [req.params.id]);
    res.json(r[0]);
});
apiRouter.get('/artistas/:id/produtos', async (req, res) => {
    const [r] = await db.query("SELECT * FROM produtos WHERE artista_id = ?", [req.params.id]);
    res.json(r);
});

// PRODUTOS (COM NOME DO ARTISTA)
apiRouter.get('/produtos', async (req, res) => {
    try {
        const [r] = await db.query(`
            SELECT p.*, a.nome AS nome_artista 
            FROM produtos p 
            LEFT JOIN artistas a ON p.artista_id = a.id 
            ORDER BY p.id ASC
        `);
        res.json(r);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Erro ao buscar produtos." });
    }
});

apiRouter.get('/produtos/:id', async (req, res) => {
    const [r] = await db.query("SELECT * FROM produtos WHERE id = ?", [req.params.id]);
    res.json(r[0]);
});

// Pedidos do Usuário
apiRouter.get('/pedidos', checkLogin, async (req, res) => {
    const [r] = await db.query("SELECT id, DATE_FORMAT(data_pedido, '%d/%m/%Y') AS data_formatada, status, valor_total FROM pedidos WHERE user_id = ? ORDER BY data_pedido DESC", [req.session.userId]);
    res.json(r);
});

// ==========================================================================
// 7. API ADMIN (CRUD COMPLETO)
// ==========================================================================

// --- Clientes ---
apiRouter.get('/clientes', checkAdmin, async (req, res) => {
    try {
        const [rows] = await db.query("SELECT id, nome, email, Telefone, cpf, DATE_FORMAT(data_nascimento, '%d/%m/%Y') as nascimento FROM users WHERE categoria = 'user' ORDER BY id DESC");
        res.json(rows);
    } catch (error) { res.status(500).json({ message: "Erro ao buscar clientes" }); }
});

apiRouter.delete('/clientes/:id', checkAdmin, async (req, res) => {
    try {
        await db.query("DELETE FROM users WHERE id = ?", [req.params.id]);
        res.json({ message: "Cliente removido" });
    } catch (error) { res.status(500).json({ message: "Erro ao remover cliente" }); }
});

// --- Artistas ---
apiRouter.post('/artistas', checkAdmin, async (req, res) => {
    await db.query("INSERT INTO artistas (nome) VALUES (?)", [req.body.nome]);
    res.status(201).json({ message: "Criado" });
});
apiRouter.put('/artistas/:id', checkAdmin, async (req, res) => {
    await db.query("UPDATE artistas SET nome=? WHERE id=?", [req.body.nome, req.params.id]);
    res.json({ message: "Atualizado" });
});
apiRouter.delete('/artistas/:id', checkAdmin, async (req, res) => {
    await db.query("DELETE FROM artistas WHERE id=?", [req.params.id]);
    res.json({ message: "Deletado" });
});

// --- Produtos (Delete) ---
apiRouter.delete('/produtos/:id', checkAdmin, async (req, res) => {
    await db.query("DELETE FROM produtos WHERE id = ?", [req.params.id]);
    res.json({ message: 'Removido' });
});

// --- Pedidos (Gestão Completa) ---
apiRouter.get('/admin/pedidos', checkAdmin, async (req, res) => {
    try {
        const sql = `
            SELECT p.id, u.nome AS nome_cliente, 
            DATE_FORMAT(p.data_pedido, '%d/%m/%Y %H:%i') AS data_formatada, 
            p.valor_total, p.forma_pagamento, p.status, p.endereco_entrega
            FROM pedidos p
            JOIN users u ON p.user_id = u.id
            ORDER BY p.data_pedido DESC
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (error) { res.status(500).json({ message: "Erro ao buscar pedidos." }); }
});

apiRouter.get('/admin/pedidos/:id/itens', checkAdmin, async (req, res) => {
    try {
        const sql = `
            SELECT pi.quantidade, pi.preco_unitario, pr.nome, pr.imagem_nomearquivo
            FROM pedido_itens pi
            JOIN produtos pr ON pi.produto_id = pr.id
            WHERE pi.pedido_id = ?
        `;
        const [itens] = await db.query(sql, [req.params.id]);
        res.json(itens);
    } catch (error) { res.status(500).json({ message: "Erro ao buscar itens." }); }
});

apiRouter.put('/admin/pedidos/:id/status', checkAdmin, async (req, res) => {
    try {
        await db.query("UPDATE pedidos SET status = ? WHERE id = ?", [req.body.status, req.params.id]);
        res.json({ message: "Status atualizado!" });
    } catch (error) { res.status(500).json({ message: "Erro ao atualizar status." }); }
});

// --- RELATÓRIOS (DASHBOARD ANALÍTICO) ---
apiRouter.get('/admin/relatorios/dados', checkAdmin, async (req, res) => {
    try {
        const [geral] = await db.query(`SELECT COUNT(*) as total_pedidos, COALESCE(SUM(valor_total), 0) as faturamento_total, COALESCE(AVG(valor_total), 0) as ticket_medio FROM pedidos WHERE status != 'Cancelado'`);
        const [porArtista] = await db.query(`SELECT a.nome, SUM(pi.quantidade) as qtd_vendida FROM pedido_itens pi JOIN produtos p ON pi.produto_id = p.id JOIN artistas a ON p.artista_id = a.id JOIN pedidos ped ON pi.pedido_id = ped.id WHERE ped.status != 'Cancelado' GROUP BY a.nome`);
        const [porMes] = await db.query(`SELECT DATE_FORMAT(data_pedido, '%Y-%m') as mes, SUM(valor_total) as total FROM pedidos WHERE status != 'Cancelado' GROUP BY mes ORDER BY mes ASC LIMIT 6`);
        res.json({ kpis: geral[0], artistas: porArtista, cronologia: porMes });
    } catch (error) { res.status(500).json({ message: "Erro ao gerar dados." }); }
});

// --- DASHBOARD ADMIN (STATS) ---
apiRouter.get('/admin/dashboard/stats', checkAdmin, async (req, res) => {
    try {
        const [faturamento] = await db.query(`SELECT COALESCE(SUM(valor_total), 0) as total FROM pedidos WHERE status != 'Cancelado'`);
        const [pendentes] = await db.query(`SELECT COUNT(*) as total FROM pedidos WHERE status = 'Pendente'`);
        const [produtos] = await db.query(`SELECT COUNT(*) as total FROM produtos`);
        const [critico] = await db.query(`SELECT COUNT(*) as total FROM produtos WHERE estoque <= 5`);
        const [ultimos] = await db.query(`SELECT p.id, u.nome, DATE_FORMAT(p.data_pedido, '%d/%m/%Y') as data, p.valor_total, p.status FROM pedidos p JOIN users u ON p.user_id = u.id ORDER BY p.data_pedido DESC LIMIT 5`);
        
        res.json({
            faturamento: faturamento[0].total,
            pendentes: pendentes[0].total,
            produtos: produtos[0].total,
            critico: critico[0].total,
            ultimos_pedidos: ultimos
        });
    } catch (error) {
        console.error("Erro dashboard:", error);
        res.status(500).json({ message: "Erro ao carregar dashboard." });
    }
});

// Registra as rotas da API
app.use('/api', apiRouter);

// ==========================================================================
// 8. INICIALIZAÇÃO DO SERVIDOR
// ==========================================================================
app.listen(port, () => {
    console.log(`\n===================================================`);
    console.log(` SERVER RODANDO EM: http://localhost:${port}`);
    console.log(`===================================================\n`);
});