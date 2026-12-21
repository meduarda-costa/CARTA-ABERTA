/* =====================================
   REINO DO INTERIOR PLUS
   CONTROLE DA CORRESPONDÊNCIA REAL
===================================== */

// 1. ELEMENTOS DO HTML

const envelope = document.getElementById("envelope");
const openButton = document.getElementById("openLetter");
const envelopeContainer = document.querySelector(".envelope-container");

const letter = document.getElementById("letter");
const closeButton = document.getElementById("closeLetter");

// 2. ELEMENTOS DA PAGINAÇÃO

const pages = document.querySelectorAll(".letter-page");

const previousButton = document.getElementById("previousPage");
const nextButton = document.getElementById("nextPage");

const pageIndicator = document.getElementById("pageIndicator");

let currentPage = 0;

// 3. SONS DA CORRESPONDÊNCIA

// Som de papel abrindo
const paperSound = new Audio("sounds/papel-abrindo.mp3");

paperSound.volume = 0.45;

// Música instrumental
const backgroundMusic = new Audio("sounds/begin-again-instrumental.mp3");

backgroundMusic.volume = 0.25;
backgroundMusic.loop = true;
backgroundMusic.preload = "auto";

// 4. VERIFICAÇÃO DOS ELEMENTOS

if (
  !envelope ||
  !openButton ||
  !envelopeContainer ||
  !letter ||
  !closeButton ||
  pages.length !== 3 ||
  !previousButton ||
  !nextButton ||
  !pageIndicator
) {
  console.error(
    "Erro: elementos da correspondência ou paginação não encontrados.",
  );
} else {
  // 5. ATUALIZAR PÁGINA

  function showPage(index) {
    if (index < 0 || index >= pages.length) {
      return;
    }

    currentPage = index;

    // Esconde todas as páginas, exceto a atual
    pages.forEach(function (page, i) {
      page.classList.toggle("active", i === currentPage);
    });

    // Atualiza indicador
    pageIndicator.textContent = `Página ${currentPage + 1} de ${pages.length}`;

    // Controla botões
    previousButton.disabled = currentPage === 0;

    nextButton.disabled = currentPage === pages.length - 1;

    // Retorna ao topo da carta
    letter.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // 6. AVANÇAR PÁGINA

  nextButton.addEventListener("click", function () {
    if (currentPage < pages.length - 1) {
      showPage(currentPage + 1);
    }
  });

  // 7. VOLTAR PÁGINA

  previousButton.addEventListener("click", function () {
    if (currentPage > 0) {
      showPage(currentPage - 1);
    }
  });

  // 8. REPRODUZIR MÚSICA

  function playBackgroundMusic() {
    backgroundMusic.currentTime = 0;

    backgroundMusic.play().catch(function (error) {
      console.warn("Não foi possível reproduzir a música:", error);
    });
  }

  // 9. PARAR MÚSICA

  function stopBackgroundMusic() {
    backgroundMusic.pause();

    backgroundMusic.currentTime = 0;
  }

  // 10. ABRIR A CORRESPONDÊNCIA

  openButton.addEventListener("click", function () {
    openButton.disabled = true;

    // Reproduz o som do papel
    paperSound.currentTime = 0;

    paperSound.play().catch(function (error) {
      console.warn("Não foi possível reproduzir o áudio do papel:", error);
    });

    // Inicia a música instrumental
    playBackgroundMusic();

    // Abre a aba do envelope
    envelope.classList.add("open");

    // Aguarda a animação
    setTimeout(function () {
      envelopeContainer.classList.add("envelope-opened");

      letter.classList.remove("hidden");

      letter.classList.remove("show-letter");

      // Sempre inicia na primeira página
      showPage(0);

      requestAnimationFrame(function () {
        letter.classList.add("show-letter");
      });
    }, 900);
  });

  // 11. FECHAR A CORRESPONDÊNCIA

  closeButton.addEventListener("click", function () {
    // Para a música
    stopBackgroundMusic();

    // Para o som do papel, caso ainda esteja tocando
    paperSound.pause();

    paperSound.currentTime = 0;

    // Fecha a carta
    letter.classList.remove("show-letter");

    letter.classList.add("hidden");

    envelope.classList.remove("open");

    envelopeContainer.classList.remove("envelope-opened");

    // Reinicia a leitura
    showPage(0);

    openButton.disabled = false;

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  });

  // 12. INICIALIZAÇÃO

  showPage(0);
}
