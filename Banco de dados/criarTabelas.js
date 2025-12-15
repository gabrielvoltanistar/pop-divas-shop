require('dotenv').config();
const { executarQuery } = require('./dbConnect');

async function criarTabelas() {
  try {
    console.log('Criando tabelas...');
Banco de dados Pop Divas Shop
-- create database pop_divas_shop;

-- use pop_divas_shop;

create TABLE users  (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    categoria ENUM('adm', 'user') NOT NULL DEFAULT 'user',
    data_nascimento DATE
);

ALTER TABLE users
ADD COLUMN Telefone VARCHAR(20) AFTER email,
ADD COLUMN endereco VARCHAR(255) AFTER data_nascimento,
ADD CONSTRAINT chk_telefone_numerico
CHECK (Telefone IS NULL OR Telefone REGEXP '^[0-9]+$');

ALTER TABLE users
ADD COLUMN foto_perfil VARCHAR(255) DEFAULT 'default-avatar.png';

ALTER TABLE users ADD COLUMN cpf VARCHAR(14);

ALTER TABLE users ADD COLUMN cep VARCHAR(10) AFTER telefone;

select * FROM users;
INSERT INTO users (nome, email, telefone, cep, senha, categoria, data_nascimento, endereco, foto_perfil, cpf)
VALUES ('Lohanny Beatriz Manso Santos', 'lohannymansano@gmail.com', '199886950240','13044025','$2b$10$wqDaRsH4VXzmCFxJZP9PpeYZiOUzHorJzE8CjWcaDRY6kN9ysWhNu', 'adm', STR_TO_DATE('19/05/2006', '%d/%m/%Y'), 'Rua Osvaldo de Andrade, 71 , Monte Cristo, Campinas', 'default-avatar.png', '489.553.178-32'),
('Ana Beatriz Santos', 'anabia@gmail.com', '11966362161','13180123', '$2b$10$WeLXFr6Vpb0dmACgU5Kra.HS3iOa76ftpxj/ncpmBzIzIvsgDqRTm', 'user', STR_TO_DATE('27/02/2007', '%d/%m/%Y'), 'Rua João Rezende, 421, Pinheiros, São Paulo', 'default-avatar.png', '402.549.518-05');

CREATE TABLE IF NOT EXISTS artistas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL UNIQUE
);

INSERT INTO artistas (id, nome) VALUES
(1, 'Ariana Grande'),
(2, 'Katy Perry'),
(3, 'Lady Gaga');

CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    versoes VARCHAR(100), -- A coluna de texto para a versão
    descricao TEXT,
    preco DECIMAL(10, 2) NOT NULL,
    estoque INT NOT NULL DEFAULT 0,
    imagem_nomearquivo VARCHAR(255),
    artista_id INT,
    FOREIGN KEY (artista_id) REFERENCES artistas(id) ON DELETE SET NULL
);

INSERT INTO produtos (id, nome, versoes, descricao, preco, estoque, imagem_nomearquivo, artista_id) VALUES
-- Produtos da Ariana Grande
(1, 'Vinil Ariana Grande - eternal sunshine (exclusive cover no. 4)', 'Vinil Vermelho', 'O sétimo álbum de estúdio de Ariana Grande em uma edição exclusiva com a capa nº 4. Inclui 13 faixas, como yes, and? e we can t be friends.', 269.99, 30, 'ariana grande eternal sushine vinil.png', 1),
(2, 'CD Ariana Grande - eternal sunshine (exclusive cover no. 1)', 'CD Padrão', 'O sétimo álbum de estúdio da superstar internacional Ariana Grande, apresentando o single de sucesso yes, and', 49.99, 40, 'ariana grande eternal sushine cd.png', 1),
(3, 'Vinil Ariana Grande - Positions (Limited Edition)', 'Vinil Coke Bottle Clear', 'O sexto álbum de estúdio de Ariana Grande em uma edição limitada especial em vinil transparente "Coke Bottle Clear".', 259.99, 18, 'ariana grande postions vinil.png', 1),
(4, 'Dangerous Woman', 'Vinil (2LP)', 'O terceiro álbum de estúdio de Ariana Grande, um dos mais bem sucedidos de 2016. Inclui os hits ''Into You'' e ''Side To Side''.', 299.99, 20, 'Ariana vinil dangerous woman.png', 1),
(5, 'Sweetener', 'Vinil (2LP)', 'O quarto álbum de estúdio de Ariana Grande. Inclui os hits ''no tears left to cry'' e ''God is a woman'' e celebra o poder feminino com uma voz impressionante.', 259.99, 35, 'ariana grande sweetener vinil.png', 1),
(6, 'My Everything (10th Anniversary)', 'Vinil (2LP)', 'Edição comemorativa de 10 anos do segundo álbum de estúdio de Ariana Grande. Inclui os sucessos ''Problem'', ''Break Free'' e ''Love Me Harder''.', 350.00, 20, 'Ariana grande ME vinil.png', 1),
-- Produtos da Katy Perry
(7, '143', 'Vinil (Silver/Standard)', '143 É UMA FESTA E TODOS ESTÃO CONVIDADOS! Katy Perry lançou o seu tão aguardado sexto álbum de estúdio.', 159.99, 40, 'katy perry 143 vinil.png', 2),
(8, '143 (Deluxe)', 'Vinil (Deluxe Edition)', 'A edição deluxe do álbum ''143'', com faixas bônus exclusivas e uma capa alternativa especial para colecionadores.', 219.99, 25, 'katy perry vinil deluxe.png', 2),
(9, '143 (Autografado)', 'Vinil (Signed Edition)', 'Uma versão exclusiva e limitada do vinil ''143'', autografada pessoalmente por Katy Perry. Item de colecionador.', 349.99, 10, 'katyperry vinil 143 e autografo.png', 2),
(10, '143', 'CD (Standard)', 'A versão em CD do sexto álbum de estúdio de Katy Perry, com 11 faixas incríveis.', 49.99, 50, 'katy perry 143 cd.png', 2),
(11, 'Smile', 'Vinil (Standard)', 'Lançado em 2020, Smile é o sexto álbum de estúdio de Katy Perry. Uma jornada em direção à luz, com histórias de resiliência, esperança e amor.', 199.99, 20, 'katy perry smile vinil.png', 2),
(12, 'Smile', 'Cassete (Importado)', 'A versão em fita cassete do álbum Smile, para uma experiência de áudio retrô e autêntica.', 89.99, 30, 'Cassete Smile katy.png', 2),
(13, 'Witness', 'Vinil (2LP)', 'Lançado em 2017, Witness reflete as mudanças no mundo e na vida pessoal de Katy, com 15 faixas que traduzem sua maturidade artística.', 199.99, 20, 'katy perry witness vinil.png', 2),
(14, 'Katy CATalog', 'Boxset (Collector''s Edition)', 'Uma caixa de edição limitada e numerada individualmente para celebrar os aniversários dos álbuns One Of The Boys, Teenage Dream e Prism.', 499.99, 12, 'box katy perry.png', 2),

-- Produtos da Lady Gaga
(15, 'Harlequin', 'Vinil (Exclusive)', 'O novo álbum Harlequin da vencedora de 14 GRAMMYs® e um Oscar®, Lady Gaga, em uma edição exclusiva em vinil.', 149.99, 25, 'lady gaga harlequin vinil.png', 3),
(16, 'Harlequin', 'CD', 'O novo álbum da vencedora de 14 GRAMMYs® e um Oscar®, Lady Gaga. Lançado em 2024, Harlequin apresenta 13 faixas inéditas.', 39.99, 50, 'ladt gaga harlequin cd.png', 3),
(17, 'BORN THIS WAY (10TH ANNIVERSARY)', 'Vinil Triplo (3LP)', 'Edição comemorativa de 10 anos em vinil triplo de 180g. Inclui o álbum original e o álbum Born This Way Reimagined com covers de outros artistas.', 499.99, 10, 'lady gaga born this way vinil.png', 3),
(18, 'ARTPOP', 'Vinil Duplo (2LP)', 'Uma celebração da obsessão com um cenário musical que leva o ouvinte a uma jornada única. Os sons dance/pop de Gaga atingiram novos patamares com ARTPOP.', 259.99, 15, 'Vinil Art Pop lady Gaga.png', 3),
(19, 'Chromatica', 'Vinil Deluxe (Hardcover Book)', 'O sexto álbum de estúdio de Lady Gaga em uma edição deluxe limitada, formato de livro com capa dura. Inclui parcerias com Ariana Grande, Elton John e BLACKPINK.', 199.99, 15, 'Lady gaga chromatica vinil.png', 3),
(20, 'The Fame', 'Vinil Translúcido (2LP + Poster)', 'Edição especial do álbum de estreia de Lady Gaga em vinil duplo azul translúcido. Inclui um pôster dobrado de 12x24 polegadas.', 249.99, 15, 'lady gaga the fame vinil.png', 3);

SET SQL_SAFE_UPDATES = 0;
UPDATE produtos SET preco = 0 WHERE preco < 0;
UPDATE produtos SET estoque = 0 WHERE estoque < 0;
SET SQL_SAFE_UPDATES = 1;

ALTER TABLE produtos ADD CONSTRAINT chk_preco_nao_negativo CHECK (preco >= 0);
ALTER TABLE produtos ADD CONSTRAINT chk_estoque_nao_negativo CHECK (estoque >= 0);

CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    data_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pendente', 'Processando', 'Enviado', 'Entregue', 'Cancelado') NOT NULL DEFAULT 'Pendente',
    valor_total DECIMAL(10, 2) NOT NULL,
    endereco_entrega TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

ALTER TABLE pedidos
ADD COLUMN forma_pagamento VARCHAR(255) AFTER valor_total;

CREATE TABLE IF NOT EXISTS pedido_itens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    produto_id INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (produto_id) REFERENCES produtos(id)
);

 console.log('Tabelas criadas/verificadas com sucesso!');
  } catch (err) {
    console.error('Erro ao criar tabelas:', err);
  } finally {
    process.exit(); 
  }
}

criarTabelas();
