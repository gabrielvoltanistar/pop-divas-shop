/**
 * Lógica do Painel do Cliente (User)
 */

// Função para controlar as Abas (Meus Dados <-> Meus Pedidos)
// Precisamos usar "window." para que o HTML consiga enxergar essa função no onclick
window.mostrarAba = function(idAba, event) {
    if(event) event.preventDefault();

    // Esconde todos os conteúdos
    document.querySelectorAll('.tab-content').forEach(div => {
        div.style.display = 'none';
    });

    // Remove a classe 'active' de todos os links do menu lateral
    document.querySelectorAll('.painel-sidebar a').forEach(a => {
        a.classList.remove('active');
    });

    // Mostra a aba clicada
    const abaSelecionada = document.getElementById(idAba);
    if (abaSelecionada) {
        abaSelecionada.style.display = 'block';
    }

    // Adiciona 'active' no link clicado
    if(event && event.target) {
        event.target.classList.add('active');
    }
};

// Quando a página carregar, busca os dados da API
document.addEventListener('DOMContentLoaded', async () => {
    
    // --- 1. CARREGAR DADOS DO PERFIL (Nome, Email, Foto) ---
    try {
        const response = await fetch('/api/me');
        if (response.ok) {
            const user = await response.json();
            
            // Atualiza os textos na tela
            const nomeEl = document.getElementById('nome-usuario');
            const emailEl = document.getElementById('email-usuario');
            const fotoEl = document.getElementById('foto-perfil-display');

            if(nomeEl) nomeEl.innerText = user.nome;
            if(emailEl) emailEl.innerText = user.email;
            
            // Se tiver foto, atualiza. Se não, mantém a padrão que já está no HTML.
            if (user.foto_perfil && fotoEl) {
                fotoEl.src = `/img/${user.foto_perfil}`;
            }
        }
    } catch (error) {
        console.error("Erro ao carregar perfil:", error);
    }

    // --- 2. CARREGAR HISTÓRICO DE PEDIDOS ---
    try {
        const resPedidos = await fetch('/api/pedidos');
        
        // Se der erro na API (ex: não logado), para por aqui
        if (!resPedidos.ok) return;

        const pedidos = await resPedidos.json();
        const container = document.getElementById('tabela-pedidos-container');
        
        if (container) {
            if (pedidos.length === 0) {
                container.innerHTML = '<p style="color: #666;">Você ainda não fez nenhum pedido.</p>';
            } else {
                // Monta a tabela HTML
                let html = `
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Data</th>
                                <th>Valor Total</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                `;

                pedidos.forEach(p => {
                    // Formata o valor para R$
                    const valorFormatado = parseFloat(p.valor_total).toFixed(2).replace('.', ',');
                    
                    // Define uma cor para o status (opcional, só para ficar bonito)
                    let corStatus = '#333';
                    if(p.status === 'Entregue') corStatus = 'green';
                    if(p.status === 'Pendente') corStatus = 'orange';
                    if(p.status === 'Cancelado') corStatus = 'red';

                    html += `
                        <tr>
                            <td>#${p.id}</td>
                            <td>${p.data_formatada}</td>
                            <td>R$ ${valorFormatado}</td>
                            <td><strong style="color: ${corStatus}">${p.status}</strong></td>
                        </tr>
                    `;
                });

                html += '</tbody></table>';
                container.innerHTML = html;
            }
        }
    } catch (error) {
        console.error("Erro ao carregar pedidos:", error);
        const container = document.getElementById('tabela-pedidos-container');
        if(container) container.innerHTML = '<p>Erro ao carregar pedidos.</p>';
    }
});