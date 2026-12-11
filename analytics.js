// Medição de visitas e cliques — Vila da Floresta
// Preencha os códigos abaixo para ligar cada ferramenta. Vazio = desligada (nada é carregado e o aviso não aparece).
const MEDICAO = {
  googleAnalytics: '', // ID de medição do Google Analytics 4, ex.: 'G-ABC123XYZ'
  clarity: '',         // Project ID do Microsoft Clarity (mapa de calor), ex.: 'abcd1234ef'
  googleAds: 'AW-18594144293',                                   // conta do Google Ads
  conversaoWhatsapp: 'AW-18594144293/CiIGCIWEqModEKXAsKJF'       // conversão "Clique no WhatsApp"
};

(() => {
  const ativo = MEDICAO.googleAnalytics || MEDICAO.clarity || MEDICAO.googleAds;
  const CHAVE = 'vf-consentimento';

  const lerEscolha = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
  const salvarEscolha = valor => { try { localStorage.setItem(CHAVE, valor); } catch { /* navegação privada */ } };

  let carregado = false;

  // Consent Mode v2 (modo avançado): a tag do Google carrega sempre, em modo restrito
  // (sem cookies e sem identificação) até o aceite
  const iniciarGoogle = () => {
    const idGoogle = MEDICAO.googleAds || MEDICAO.googleAnalytics;
    if (!idGoogle || window.gtag) return;
    const estado = lerEscolha() === 'aceito' ? 'granted' : 'denied';

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      ad_storage: estado,
      ad_user_data: estado,
      ad_personalization: estado,
      analytics_storage: estado,
      wait_for_update: 500
    });
    window.gtag('set', 'url_passthrough', true); // mantém o clique do anúncio rastreável sem cookies
    window.gtag('js', new Date());
    if (MEDICAO.googleAnalytics) window.gtag('config', MEDICAO.googleAnalytics, { anonymize_ip: true });
    if (MEDICAO.googleAds) window.gtag('config', MEDICAO.googleAds);

    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + idGoogle;
    document.head.appendChild(s);
  };
  iniciarGoogle();

  const carregarFerramentas = () => {
    if (carregado) return;
    carregado = true;

    // No aceite, o Google sai do modo restrito
    if (window.gtag) {
      window.gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted'
      });
    }

    if (MEDICAO.clarity) {
      (function (c, l, a, r, i) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        const t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        const y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', MEDICAO.clarity);
      window.clarity('consent');
    }
  };

  // Registra um evento nas ferramentas que estiverem ligadas
  const registrar = (nome, detalhes = {}) => {
    if (window.gtag) window.gtag('event', nome, detalhes);
    if (window.clarity) window.clarity('event', nome);
  };

  // Cliques que interessam à escola
  const classificar = link => {
    const href = link.getAttribute('href') || '';
    if (href.includes('wa.me/') || href.includes('api.whatsapp.com')) return 'clique_whatsapp';
    if (href.includes('1dm1AGLXSvxfG4kwscQGBtVG2qJahGq1nynopiqJg7ZM')) return 'clique_ficha_interesse';
    if (href.includes('docs.google.com/forms')) return 'clique_formulario_visita';
    if (href.includes('instagram.com')) return 'clique_instagram';
    if (href.startsWith('mailto:')) return 'clique_email';
    if (href.includes('google.com/maps')) return 'clique_mapa';
    if (/(^|\/)matriculas(\/|$)/.test(href)) return 'clique_matriculas';
    if (/(^|\/)fundamental-i(\/|$)/.test(href)) return 'clique_fundamental';
    return null;
  };

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link) {
      const nome = classificar(link);
      if (nome === 'clique_whatsapp' && window.gtag && MEDICAO.conversaoWhatsapp) {
        window.gtag('event', 'conversion', { send_to: MEDICAO.conversaoWhatsapp, transport_type: 'beacon' });
      }
      if (nome) {
        registrar(nome, {
          texto_do_link: (link.textContent.trim() || link.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 80),
          destino: link.href,
          pagina: location.pathname
        });
      }
      return;
    }
    const botaoVideo = event.target.closest('[data-video]');
    if (botaoVideo) registrar(botaoVideo.dataset.video === 'som' ? 'video_som' : 'video_pausa_play');
  });

  // Aviso de cookies (LGPD)
  const mostrarAviso = () => {
    if (document.querySelector('.aviso-cookies')) return;
    const caminhoPrivacidade = document.documentElement.dataset.privacidade || '/privacidade/';
    const aviso = document.createElement('div');
    aviso.className = 'aviso-cookies';
    aviso.setAttribute('role', 'region');
    aviso.setAttribute('aria-label', 'Aviso de cookies');
    aviso.innerHTML = `
      <p>Usamos cookies para entender como o site é visitado e melhorar sua experiência.
      <a href="${caminhoPrivacidade}">Saiba mais</a>.</p>
      <div class="aviso-cookies-acoes">
        <button type="button" class="aviso-cookies-recusar">Recusar</button>
        <button type="button" class="aviso-cookies-aceitar">Aceitar</button>
      </div>`;
    document.body.appendChild(aviso);
    aviso.querySelector('.aviso-cookies-aceitar').addEventListener('click', () => {
      salvarEscolha('aceito'); aviso.remove(); carregarFerramentas();
    });
    aviso.querySelector('.aviso-cookies-recusar').addEventListener('click', () => {
      salvarEscolha('recusado'); aviso.remove();
    });
  };

  // Permite rever a escolha (link "Preferências de cookies" na página de privacidade e no rodapé)
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-preferencias-cookies]')) return;
    event.preventDefault();
    if (!ativo) return;
    try { localStorage.removeItem(CHAVE); } catch { /* ignora */ }
    if (carregado) { location.reload(); return; }
    mostrarAviso();
  });

  if (!ativo) return;
  const escolha = lerEscolha();
  if (escolha === 'aceito') carregarFerramentas();
  else if (escolha !== 'recusado') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrarAviso);
    else mostrarAviso();
  }
})();
