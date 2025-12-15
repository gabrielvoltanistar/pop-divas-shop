document.addEventListener('DOMContentLoaded', () => {
    if (typeof pageProductData === 'undefined') {
        console.error("Erro: A variável 'pageProductData' não foi encontrada.");
        return;
    }

    // Seleção de todos os elementos necessários
    const imagemPrincipal = document.getElementById('imagem-principal');
    const miniaturasContainer = document.querySelector('.miniaturas');
    const tituloProduto = document.querySelector('.detalhes-produto h2');
    const descricaoProduto = document.querySelector('.detalhes-produto .descricao');
    const precoProduto = document.querySelector('.detalhes-produto .preco');
    const versaoSelect = document.getElementById('versao-select');
    const quantidadeSelect = document.getElementById('quantidade');
    const formCompra = document.getElementById('form-compra');
    const versaoLabel = document.querySelector('label[for="versao-select"]');

    const versoesProduto = pageProductData;

    // Função para atualizar TODOS os detalhes (usado ao trocar de VERSÃO)
    function atualizarDetalhesProduto(index) {
        const versaoSelecionada = versoesProduto[index];
        if (!versaoSelecionada) return;

        // Atualiza tudo: imagem, título, descrição, preço
        imagemPrincipal.src = versaoSelecionada.imagem;
        tituloProduto.textContent = versaoSelecionada.titulo;
        descricaoProduto.textContent = versaoSelecionada.descricao;
        precoProduto.textContent = versaoSelecionada.preco;
        
        if (versaoSelect) versaoSelect.selectedIndex = index;
        
        // Gera as miniaturas para a versão selecionada
        gerarMiniaturas(versaoSelecionada);
    }

    // NOVA FUNÇÃO: Gera as miniaturas com base na versão atual
    function gerarMiniaturas(versao) {
        miniaturasContainer.innerHTML = ''; // Limpa as miniaturas existentes

        // Adiciona a miniatura da imagem principal da versão
        criarMiniatura(versao.imagem);

        // Se houver imagens adicionais (ex: parte de trás), cria miniaturas para elas
        if (versao.additionalImages && Array.isArray(versao.additionalImages)) {
            versao.additionalImages.forEach(imgSrc => {
                criarMiniatura(imgSrc);
            });
        }
    }

    // NOVA FUNÇÃO AUXILIAR: Cria um elemento de imagem de miniatura
    function criarMiniatura(src) {
        const miniaturaImg = document.createElement('img');
        miniaturaImg.src = src;
        miniaturaImg.classList.add('miniatura');
        // Ao clicar, apenas troca a imagem principal, não mexe em mais nada
        miniaturaImg.addEventListener('click', () => {
            imagemPrincipal.src = src;
        });
        miniaturasContainer.appendChild(miniaturaImg);
    }

    // Lógica principal de configuração da interface
    versaoSelect.innerHTML = '';

    if (versoesProduto.length > 1) { // Múltiplas VERSÕES
        versoesProduto.forEach((versao, index) => {
            const option = document.createElement('option');
            option.textContent = versao.titulo;
            versaoSelect.appendChild(option);
        });
        versaoSelect.addEventListener('change', () => {
            const selectedIndex = versaoSelect.selectedIndex;
            atualizarDetalhesProduto(selectedIndex);
        });
    } else { // Versão ÚNICA
        if (versaoLabel) versaoLabel.style.display = 'none';
        if (versaoSelect) versaoSelect.style.display = 'none';
    }

    // Lógica do formulário de compra (permanece a mesma)
    formCompra.addEventListener('submit', (event) => {
        event.preventDefault();
        const indexVersaoAtual = versaoSelect.selectedIndex >= 0 ? versaoSelect.selectedIndex : 0;
        const produtoInfo = versoesProduto[indexVersaoAtual];
        const quantidade = parseInt(quantidadeSelect.value, 10);

        let carrinho = JSON.parse(localStorage.getItem('carrinho')) || [];
        const itemExistente = carrinho.find(item => item.id === produtoInfo.id);

        if (itemExistente) {
            itemExistente.quantidade += quantidade;
        } else {
            carrinho.push({
                id: produtoInfo.id,
                titulo: produtoInfo.titulo,
                preco: produtoInfo.preco,
                imagem: produtoInfo.imagem,
                quantidade: quantidade
            });
        }

        localStorage.setItem('carrinho', JSON.stringify(carrinho));
        window.location.href = 'carrinho.html';
    });

    // Inicia a página com os detalhes do primeiro item.
    atualizarDetalhesProduto(0);
});