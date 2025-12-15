document.addEventListener('DOMContentLoaded', async () => {
    // Tenta encontrar o elemento do dropdown. 
    // Aceita 'nav-artists-dropdown' (usado na Home) ou 'artists-dropdown' (usado no Template/Outros)
    const dropdown = document.getElementById('nav-artists-dropdown') || document.getElementById('artists-dropdown');

    // Se não encontrar o menu nesta página, encerra o script silenciosamente
    if (!dropdown) return;

    try {
        const response = await fetch('/api/artistas');
        if (!response.ok) throw new Error('Falha na requisição');
        
        const artistas = await response.json();
        
        dropdown.innerHTML = ''; // Limpa o texto "Carregando..."

        if (artistas.length === 0) {
            dropdown.innerHTML = '<li><a href="#">Sem artistas</a></li>';
            return;
        }

        artistas.forEach(artista => {
            const li = document.createElement('li');
            // Cria o link dinâmico: /artista/1, /artista/2, etc.
            li.innerHTML = `<a href="/artista/${artista.id}">${artista.nome}</a>`;
            dropdown.appendChild(li);
        });

    } catch (error) {
        console.error('Erro ao carregar menu de artistas:', error);
        dropdown.innerHTML = '<li><a href="#">Erro ao carregar</a></li>';
    }
});