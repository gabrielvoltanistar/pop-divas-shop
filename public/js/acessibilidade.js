document.addEventListener('DOMContentLoaded', () => {
    // 1. Verifica suporte
    if (!('speechSynthesis' in window)) {
        const container = document.querySelector('.acessibilidade-container');
        if (container) container.style.display = 'none';
        return;
    }

    const btnVoz = document.getElementById('btn-voz');
    const btnParar = document.getElementById('btn-parar-voz');
    
    // Ler o corpo inteiro (body)
    const areaLeitura = document.body;
    
    let synth = window.speechSynthesis;
    let rascunhoVoz = null;
    let textNodes = [];

    if (!btnVoz || !btnParar) return;

    // --- FUNÇÃO 1: Mapear todos os textos ---
    function getTextNodes(node) {
        let nodes = [];
        if (node.nodeType === Node.TEXT_NODE) {
            if (node.nodeValue.trim() !== '') {
                nodes.push(node);
            }
        } else {
            for (let child of node.childNodes) {
                const tag = child.tagName;
                const classe = child.className;
                
                if (classe !== 'acessibilidade-container' && 
                    tag !== 'SCRIPT' && 
                    tag !== 'STYLE' && 
                    tag !== 'NOSCRIPT') {
                    
                    nodes = nodes.concat(getTextNodes(child));
                }
            }
        }
        return nodes;
    }

    // --- FUNÇÃO 2: Grifar a palavra ---
    function highlightWord(charIndex) {
        let count = 0;
        for (let node of textNodes) {
            let nodeLength = node.nodeValue.length;
            
            if (charIndex >= count && charIndex < count + nodeLength) {
                let start = charIndex - count;
                let end = start;
                while (end < nodeLength && !/\s/.test(node.nodeValue[end])) {
                    end++;
                }

                const range = document.createRange();
                range.setStart(node, start);
                range.setEnd(node, end);
                
                const selection = window.getSelection();
                selection.removeAllRanges(); 
                selection.addRange(range);   
                
                break; 
            }
            count += nodeLength + 1; 
        }
    }

    // --- EVENTO: PLAY ---
    btnVoz.addEventListener('click', () => {
        synth.cancel();
        window.getSelection().removeAllRanges();

        textNodes = getTextNodes(areaLeitura);
        const textoParaLer = textNodes.map(n => n.nodeValue).join(' ');

        if (!textoParaLer.trim()) return;

        rascunhoVoz = new SpeechSynthesisUtterance(textoParaLer);
        rascunhoVoz.lang = 'pt-BR';
        rascunhoVoz.rate = 1.0; 

        rascunhoVoz.onboundary = (event) => {
            if (event.name === 'word') {
                highlightWord(event.charIndex);
            }
        };

        rascunhoVoz.onstart = () => {
            btnVoz.classList.add('hidden');
            btnParar.classList.remove('hidden');
        };

        rascunhoVoz.onend = () => {
            // Quando acaba, volta o ícone de ACESSIBILIDADE
            btnVoz.innerHTML = '<i class="fa-solid fa-universal-access"></i>';
            
            btnVoz.classList.remove('hidden');
            btnParar.classList.add('hidden');
            window.getSelection().removeAllRanges(); 
        };

        synth.speak(rascunhoVoz);
    });

    // --- EVENTO: STOP ---
    btnParar.addEventListener('click', () => {
        synth.cancel();
        
        // Quando para, volta o ícone de ACESSIBILIDADE
        btnVoz.innerHTML = '<i class="fa-solid fa-universal-access"></i>';

        btnVoz.classList.remove('hidden');
        btnParar.classList.add('hidden');
        window.getSelection().removeAllRanges(); 
    });
});