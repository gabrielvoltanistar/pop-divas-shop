document.addEventListener('DOMContentLoaded', async () => {
    
    // --- 1. PREENCHIMENTO AUTOMÁTICO DO CEP ---
    const inputCepFrete = document.getElementById('cep');
    if (inputCepFrete) {
        try {
            const response = await fetch('/api/me');
            if (response.ok) {
                const user = await response.json();
                if (user.cep) {
                    inputCepFrete.value = user.cep;
                }
            }
        } catch (error) { console.log("Visitante não logado."); }
    }

    // --- 2. LÓGICA DA TABELA E CÁLCULOS ---
    const corpoTabela = document.querySelector('table tbody');
    let carrinho = JSON.parse(localStorage.getItem('carrinho')) || [];
    let valorSubtotal = 0;
    let valorFrete = 0;
    let taxaDesconto = 0.05; // 5% Pix
    let freteCalculado = false; 

    function renderizarCarrinho() {
        corpoTabela.innerHTML = '';
        if (carrinho.length === 0) {
            corpoTabela.innerHTML = '<tr><td colspan="5" style="padding: 20px; text-align: center; color: #555;">Seu carrinho está vazio. 🛒</td></tr>';
            valorSubtotal = 0; valorFrete = 0; freteCalculado = false;
            atualizarTotais();
        } else {
            carrinho.forEach(item => {
                const linha = document.createElement('tr');
                linha.dataset.id = item.id;
                linha.innerHTML = `
                    <td style="text-align: left; display: flex; align-items: center; gap: 10px;">
                        <img src="${item.imagem}" width="60" style="border-radius: 4px;"> ${item.titulo}
                    </td>
                    <td><input type="number" value="${item.quantidade}" min="1" class="quantidade" style="width: 50px; text-align: center;"></td>
                    <td class="preco-unitario">${item.preco}</td>
                    <td class="preco-total">R$ 0,00</td>
                    <td><button class="remover-produto" style="background-color: #c0392b; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Remover</button></td>
                `;
                corpoTabela.appendChild(linha);
            });
            recalcularTudo();
        }
    }

    function recalcularTudo() {
        valorSubtotal = 0;
        const linhas = corpoTabela.querySelectorAll('tr');
        linhas.forEach(linha => {
            const precoStr = linha.querySelector('.preco-unitario').innerText;
            const preco = parseFloat(precoStr.replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
            const qtdInput = linha.querySelector('.quantidade');
            
            // Verifica se é uma linha de produto válida (não a msg de vazio)
            if (qtdInput) {
                const qtd = parseInt(qtdInput.value);
                const totalLinha = preco * qtd;
                linha.querySelector('.preco-total').innerText = `R$ ${totalLinha.toFixed(2).replace('.', ',')}`;
                valorSubtotal += totalLinha;
            }
        });
        atualizarTotais();
    }

    function atualizarTotais() {
        const valorDescontoDinheiro = valorSubtotal * taxaDesconto;
        const totalFinal = (valorSubtotal - valorDescontoDinheiro) + valorFrete;

        const elSubtotal = document.getElementById('subtotal');
        if(elSubtotal) elSubtotal.innerText = `R$ ${valorSubtotal.toFixed(2).replace('.', ',')}`;
        
        const elFrete = document.getElementById('valor-frete');
        if(elFrete) elFrete.innerText = `R$ ${valorFrete.toFixed(2).replace('.', ',')}`;

        const elDesconto = document.getElementById('valor-desconto');
        if(elDesconto) elDesconto.innerText = `- R$ ${valorDescontoDinheiro.toFixed(2).replace('.', ',')}`;
        
        const elTotal = document.getElementById('total-final');
        if(elTotal) elTotal.innerText = `R$ ${totalFinal.toFixed(2).replace('.', ',')}`;
        
        atualizarDropdownParcelas(totalFinal);
    }

    function atualizarDropdownParcelas(valorTotal) {
        const divParcelamento = document.getElementById('div-parcelamento');
        const selectParcelas = document.getElementById('parcelas');
        if (divParcelamento.style.display === 'none') return;
        
        selectParcelas.innerHTML = '';
        if (valorTotal <= 0) return;

        for (let i = 1; i <= 12; i++) {
            const valorParcela = valorTotal / i;
            if (i > 1 && valorParcela < 5) break; 
            const option = document.createElement('option');
            option.value = i;
            option.text = `${i}x de R$ ${valorParcela.toFixed(2).replace('.', ',')} sem juros`;
            selectParcelas.add(option);
        }
    }

    // --- 3. EVENTOS ---
    const radiosPagamento = document.querySelectorAll('input[name="pagamento"]');
    const divParcelamento = document.getElementById('div-parcelamento');

    radiosPagamento.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const tipo = e.target.value;
            if (tipo === 'Pix') { taxaDesconto = 0.05; divParcelamento.style.display = 'none'; } 
            else if (tipo === 'Cartão de Crédito') { taxaDesconto = 0; divParcelamento.style.display = 'block'; } 
            else { taxaDesconto = 0; divParcelamento.style.display = 'none'; }
            atualizarTotais();
        });
    });

    corpoTabela.addEventListener('input', (e) => {
        if (e.target.classList.contains('quantidade')) {
            const id = e.target.closest('tr').dataset.id;
            const item = carrinho.find(i => i.id === id);
            if (item) { item.quantidade = parseInt(e.target.value); if(item.quantidade < 1) item.quantidade = 1; }
            localStorage.setItem('carrinho', JSON.stringify(carrinho));
            recalcularTudo();
        }
    });

    corpoTabela.addEventListener('click', (e) => {
        if (e.target.classList.contains('remover-produto')) {
            const id = e.target.closest('tr').dataset.id;
            carrinho = carrinho.filter(i => i.id !== id);
            localStorage.setItem('carrinho', JSON.stringify(carrinho));
            renderizarCarrinho();
        }
    });

    const btnFrete = document.getElementById('btn-calcular-frete');
    if(btnFrete) {
        btnFrete.addEventListener('click', () => {
            const cep = document.getElementById('cep').value.replace(/\D/g, ''); 
            if(cep.length !== 8) { 
                Swal.fire({ icon: 'error', title: 'CEP Inválido', text: 'Digite 8 números para calcular.', confirmButtonColor: '#F1C27D' });
                freteCalculado = false; 
                return; 
            }
            valorFrete = 25.00;
            freteCalculado = true; 
            document.getElementById('msg-frete').innerText = `Frete calculado: R$ 25,00 (PAC)`;
            document.getElementById('msg-frete').style.color = "green";
            atualizarTotais();
        });
    }

    // --- 4. FINALIZAR COMPRA (COM VALIDAÇÕES SWEETALERT) ---
    const btnFinalizar = document.getElementById('btn-finalizar');
    if (btnFinalizar) {
        btnFinalizar.addEventListener('click', async () => {
            
            // 1. Validação Carrinho Vazio
            if (carrinho.length === 0) {
                return Swal.fire({
                    icon: 'warning',
                    title: 'Carrinho Vazio!',
                    text: 'Adicione produtos antes de finalizar a compra.',
                    confirmButtonColor: '#F1C27D'
                });
            }

            // 2. Validação Frete não Calculado
            if (!freteCalculado) {
                return Swal.fire({
                    icon: 'warning',
                    title: 'Frete não calculado',
                    text: 'Por favor, digite seu CEP e clique em "Calcular" antes de prosseguir.',
                    confirmButtonColor: '#F1C27D'
                });
            }

            try {
                const checkLogin = await fetch('/api/me');
                if (!checkLogin.ok) { 
                    Swal.fire({ icon: 'info', title: 'Login Necessário', text: 'Faça login para finalizar.', confirmButtonColor: '#F1C27D' })
                        .then(() => window.location.href = "/login.html");
                    return; 
                }
            } catch (e) { return; }

            const opcaoPagamento = document.querySelector('input[name="pagamento"]:checked');
            let formaPagamento = opcaoPagamento ? opcaoPagamento.value : "Pix";
            
            if (formaPagamento === 'Cartão de Crédito') {
                const selectParcelas = document.getElementById('parcelas');
                const textoParcelas = selectParcelas.options[selectParcelas.selectedIndex].text;
                formaPagamento = `Cartão de Crédito (${textoParcelas})`;
            }

            const desconto = valorSubtotal * taxaDesconto;
            const totalFinal = (valorSubtotal - desconto) + valorFrete;

            const dadosCompra = { subtotal: valorSubtotal, desconto: desconto, frete: valorFrete, total: totalFinal, pagamento: formaPagamento };
            localStorage.setItem('dadosCheckout', JSON.stringify(dadosCompra));
            window.location.href = "/confirmacao.html";
        });
    }

    renderizarCarrinho();
});