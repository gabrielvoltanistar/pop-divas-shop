document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/me');
        
        // Se não estiver logado, para por aqui
        if (!response.ok) return;

        const user = await response.json();
        
        // --- DEPURAÇÃO (Olhe no Console do Navegador - F12) ---
        console.log("--> Dados do Usuário:", user);
        console.log("--> Categoria vinda do banco:", user.categoria);
        // ------------------------------------------------------

        // Tratamento da categoria: Converte para minúsculas e remove espaços em branco
        // Isso resolve problemas se no banco estiver 'Admin', 'ADM', 'adm ' etc.
        const categoriaLimpa = user.categoria ? user.categoria.toLowerCase().trim() : 'user';

        // Pega o primeiro nome
        const primeiroNome = user.nome.split(' ')[0]; 

        const btnLogin = document.querySelector('.btn-login');

        if (btnLogin) {
            const liElement = btnLogin.closest('li');
            const fotoUrl = user.foto_perfil ? `/img/${user.foto_perfil}` : '/img/default-avatar.png';

            // --- LÓGICA DO LINK E TEXTO ---
            let linkPainel = '/painel';     // Padrão (User)
            let textoBotao = 'Meu Painel';  // Padrão (User)

            // Verifica se é admin (aceita 'adm' ou 'admin')
            if (categoriaLimpa === 'adm' || categoriaLimpa === 'admin') {
                console.log("--> Usuário identificado como ADMIN");
                linkPainel = '/admin/dashboard';
                textoBotao = 'Painel Admin';
            } else {
                console.log("--> Usuário identificado como CLIENTE COMUM");
            }

            // Injeta o HTML
            liElement.innerHTML = `
                <div class="user-menu-container">
                    <a href="#" class="user-profile-link">
                        <img src="${fotoUrl}" alt="Perfil" class="nav-profile-img">
                    </a>
                    
                    <ul class="user-dropdown">
                        <li class="user-greeting">Olá, ${primeiroNome}</li>
                        
                        <!-- Link dinâmico -->
                        <li><a href="${linkPainel}">${textoBotao}</a></li>
                        
                        <li><a href="/logout" class="logout-link">Sair</a></li>
                    </ul>
                </div>
            `;
        }
    } catch (error) {
        console.error("Erro auth:", error);
    }
});