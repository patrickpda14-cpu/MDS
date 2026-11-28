document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-inscricao');
  const perfilSelect = document.getElementById('perfil');
  const camposEstudante = document.getElementById('campos-estudante');
  const cursoInput = document.getElementById('curso');
  const semestreInput = document.getElementById('semestre');
  const mensagemStatus = document.getElementById('mensagem-status');
  const botaoEnviar = document.getElementById('btn-inscrever') || (form ? form.querySelector('button[type="submit"]') : null);

  const URL_PLANILHA = 'https://script.google.com/macros/s/AKfycbzUXVHHPhKeiTD3U-xo8CK_NtehLlOpsWHNXTEPlPe_78Zc04bSWVnW2dBdv6tL7-IEuw/exec';
  const NUMERO_WPP = '5554996186454';

  // =========================================================================
  // ROLOS DA PROFESSORA: CLIQUE PARA AVANÇAR + AUTOMÁTICO A CADA 30 SEGUNDOS
  // =========================================================================
  const TEMPO_AUTO_MS = 30000;

  function iniciarCarrossel(seletorItens, seletorContainer, tempoMs) {
    const itens = document.querySelectorAll(seletorItens);
    const container = document.querySelector(seletorContainer);
    if (!itens.length) return;

    let indice = 0;
    let timer = null;

    function mostrarItem(novoIndice) {
      itens.forEach((item) => item.classList.remove('ativo'));
      indice = (novoIndice + itens.length) % itens.length;
      itens[indice].classList.add('ativo');
    }

    function reiniciarTimer() {
      if (timer) clearInterval(timer);
      if (itens.length > 1) {
        timer = setInterval(() => {
          mostrarItem(indice + 1);
        }, tempoMs);
      }
    }

    const jaTemAtivo = Array.from(itens).some((item) => item.classList.contains('ativo'));
    if (!jaTemAtivo) {
      itens[0].classList.add('ativo');
    } else {
      const idxInicial = Array.from(itens).findIndex((item) => item.classList.contains('ativo'));
      if (idxInicial >= 0) indice = idxInicial;
    }

    itens.forEach((item) => {
      item.addEventListener('click', () => {
        if (itens.length <= 1) return;
        mostrarItem(indice + 1);
        reiniciarTimer();
      });
    });

    if (container && !container.dataset.carrosselClick) {
      container.dataset.carrosselClick = '1';
      container.addEventListener('click', (event) => {
        if (event.target === container && itens.length > 1) {
          mostrarItem(indice + 1);
          reiniciarTimer();
        }
      });
    }

    reiniciarTimer();
  }

  iniciarCarrossel('#professora .professora-foto img', '#professora .professora-foto', TEMPO_AUTO_MS);
  iniciarCarrossel('.bio-cards-rolo .bio-card', '.bio-cards-rolo', TEMPO_AUTO_MS);

  if (!form) return;

  let enviando = false;

  function atualizarCamposEstudante() {
    if (!perfilSelect || !camposEstudante || !cursoInput || !semestreInput) return;

    const ehEstudante = perfilSelect.value === 'Estudante';
    camposEstudante.hidden = !ehEstudante;
    cursoInput.required = ehEstudante;
    semestreInput.required = ehEstudante;

    if (!ehEstudante) {
      cursoInput.value = '';
      semestreInput.value = '';
    }
  }

  if (perfilSelect) {
    perfilSelect.addEventListener('change', atualizarCamposEstudante);
    atualizarCamposEstudante();
  }

  function normalizarWhatsAppBR(valor) {
    let digitos = String(valor || '').replace(/\D/g, '');

    // Se digitou sem "055" na frente (ex.: 54912345678 ou 054912345678)
    if (digitos.length === 10 || digitos.length === 11) {
      digitos = '055' + digitos;
    } else if (digitos.length === 12 && digitos.startsWith('0')) {
      // Ex.: 054912345678 -> remove o zero do DDD e prefixa 055
      digitos = '055' + digitos.slice(1);
    } else if (digitos.length === 13 && digitos.startsWith('55')) {
      // Ex.: 5554912345678 -> adiciona o "0" inicial para virar 05554912345678
      digitos = '0' + digitos;
    }

    // Formato válido: 055 + DDD (2 dígitos) + 9 + 8 dígitos (14 dígitos no total)
    const valido = /^055[1-9]\d9\d{8}$/.test(digitos);

    // Formato visual: "055 dd 9 12345678"
    const formatado = valido
      ? `${digitos.slice(0, 3)} ${digitos.slice(3, 5)} ${digitos.slice(5, 6)} ${digitos.slice(6)}`
      : digitos;

    return { valido, numero: digitos, formatado };
  }

  function validarEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim().toLowerCase());
  }

  function mostrarErro(texto) {
    if (mensagemStatus) {
      mensagemStatus.textContent = texto;
      mensagemStatus.classList.add('erro');
    }
  }

  function enviarParaPlanilha(urlComDados) {
    return new Promise((resolve) => {
      let concluido = false;
      const finalizar = () => {
        if (!concluido) {
          concluido = true;
          resolve();
        }
      };

      fetch(urlComDados, {
        method: 'GET',
        mode: 'no-cors',
        keepalive: true,
        cache: 'no-store'
      })
        .then(finalizar)
        .catch(finalizar);

      setTimeout(finalizar, 2000);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (enviando) return;

    const nome = (document.getElementById('nome')?.value || '').trim();
    const email = (document.getElementById('email')?.value || '').trim().toLowerCase();
    const estado = (document.getElementById('estado')?.value || '').trim();
    const cidadeDigitada = (document.getElementById('cidade')?.value || '').trim();
    const wppBruto = document.getElementById('whatsapp')?.value || '';
    const perfil = perfilSelect ? perfilSelect.value : '';
    const curso = perfil === 'Estudante' && cursoInput ? cursoInput.value.trim() : '';
    const semestre = perfil === 'Estudante' && semestreInput ? semestreInput.value.trim() : '';

    if (!estado) {
      mostrarErro('Selecione o seu estado.');
      return;
    }

    if (!cidadeDigitada) {
      mostrarErro('Digite o nome da sua cidade.');
      return;
    }

    const wppCheck = normalizarWhatsAppBR(wppBruto);
    if (!wppCheck.valido) {
      mostrarErro('Digite um número de WhatsApp válido com DDD (ex.: 055 54 9 12345678).');
      return;
    }

    if (!validarEmail(email)) {
      mostrarErro('Digite um endereço de e-mail válido.');
      return;
    }

    const cidade = `${cidadeDigitada} - ${estado}`;

    enviando = true;

    if (mensagemStatus) {
      mensagemStatus.classList.remove('erro');
      mensagemStatus.textContent = 'Verificando cadastro e abrindo o WhatsApp...';
    }

    if (botaoEnviar) {
      botaoEnviar.disabled = true;
      botaoEnviar.textContent = 'Enviando...';
    }

    const params = new URLSearchParams({
      nome,
      whatsapp: wppCheck.formatado,
      email,
      cidade,
      perfil,
      curso,
      semestre,
      status_contato: 'novo'
    });

    const urlComDados = `${URL_PLANILHA}?${params.toString()}`;

    await enviarParaPlanilha(urlComDados);

    let mensagem = `Olá! Me chamo ${nome}, sou (${perfil}) e quero me inscrever no Método MDS.`;
    if (cidade) mensagem += `\nCidade: ${cidade}`;
    if (perfil === 'Estudante') mensagem += `\nCurso/Semestre: ${curso} - ${semestre}`;

    window.location.href = `https://wa.me/${NUMERO_WPP}?text=${encodeURIComponent(mensagem)}`;
  });
});