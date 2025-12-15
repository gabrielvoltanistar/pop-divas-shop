const mysql = require('mysql2');

// Cria o Pool de Conexões com o banco de dados
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'pop_divas_shop', 
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Exporta o pool com suporte a Promises para usarmos async/await
module.exports = pool.promise();