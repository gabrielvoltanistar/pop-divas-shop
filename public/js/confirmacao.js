document.addEventListener('DOMContentLoaded', async () => {
    
    // 1. Carrega dados do usuário
    try {
        const resUser = await fetch('/api/me');
        if (!resUser.ok) {
            Swal.fire({
                icon: 'warning',
                title: 'Sessão Expirada',
                text: 'Faça login novamente.',
                confirmButtonColor: '#F1C27D'
            }).then(() => window.location.href = "/login.html");
            return;
        }
        const user = await resUser.json();
        
        document.getElementById('conf-nome').innerText = user.nome;
        document.getElementById('conf-email').innerText = user.email;
        document.getElementById('conf-telefone').innerText = user.Telefone || "Não informado";
        document.getElementById('conf-endereco').innerText = user.endereco || "Endereço não cadastrado.";
        document.getElementById('conf-cpf').innerText = user.cpf || "Não informado";
        document.getElementById('conf-cep').innerText = user.cep || "Não informado";
        
    } catch (e) { console.error("Erro usuário", e); }

    // 2. Carrega dados do Carrinho
    const carrinho = JSON.parse(localStorage.getItem('carrinho')) || [];
    const dadosCheckout = JSON.parse(localStorage.getItem('dadosCheckout'));

    if (carrinho.length === 0 || !dadosCheckout) {
        Swal.fire({
            icon: 'info',
            title: 'Carrinho Vazio',
            text: 'Você será redirecionado.',
            confirmButtonColor: '#F1C27D'
        }).then(() => window.location.href = "/carrinho.html");
        return;
    }

    // Preenche lista visual
    const listaUl = document.getElementById('lista-produtos');
    carrinho.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${item.quantidade}x ${item.titulo}</span><span>${item.preco}</span>`;
        listaUl.appendChild(li);
    });

    // Preenche valores
    document.getElementById('conf-pagamento').innerText = dadosCheckout.pagamento;
    document.getElementById('conf-subtotal').innerText = `R$ ${dadosCheckout.subtotal.toFixed(2).replace('.', ',')}`;
    document.getElementById('conf-desconto').innerText = `- R$ ${dadosCheckout.desconto.toFixed(2).replace('.', ',')}`;
    document.getElementById('conf-frete').innerText = `R$ ${dadosCheckout.frete.toFixed(2).replace('.', ',')}`;
    document.getElementById('conf-total').innerText = `R$ ${dadosCheckout.total.toFixed(2).replace('.', ',')}`;

    // --- 3. BOTÃO FINALIZAR (Com SweetAlert) ---
    document.getElementById('btn-finalizar-real').addEventListener('click', async () => {
        const btn = document.getElementById('btn-finalizar-real');
        const textoOriginal = btn.innerText;
        
        try {
            btn.innerText = "Processando...";
            btn.disabled = true;

            const res = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    itens: carrinho, 
                    total: dadosCheckout.total,
                    pagamento: dadosCheckout.pagamento
                })
            });

            const resultado = await res.json();

            if (res.ok) {
                // Sucesso
                localStorage.removeItem('carrinho');
                localStorage.removeItem('dadosCheckout');
                window.location.href = resultado.redirectUrl; // Vai para AbacatePay
            } else {
                // ERRO DE ESTOQUE OU OUTRO (Aqui aparece o alerta bonito)
                Swal.fire({
                    icon: 'error',
                    title: 'Não foi possível finalizar',
                    text: resultado.message, // Ex: "O produto X tem apenas Y unidades"
                    confirmButtonColor: '#F1C27D'
                });
                btn.innerText = "Tentar Novamente";
                btn.disabled = false;
            }

        } catch (error) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Erro de Conexão',
                text: 'Verifique sua internet e tente novamente.',
                confirmButtonColor: '#F1C27D'
            });
            btn.innerText = textoOriginal;
            btn.disabled = false;
        }
    });
});