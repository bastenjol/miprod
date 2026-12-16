// MiProd — les formes géométriques bougent avec le défilement, sur toutes les pages.
// Chaque forme glisse (verticalement et latéralement) à sa propre vitesse et grandit
// fortement au fil du défilement ; les triangles tournent.
// Désactivé si le visiteur a demandé de réduire les animations.
(() => {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Réglages : déplacements en px, rotation en degrés, agrandissement en « puissance de 2 »
  // (zoom 1 = la forme passe de 50 % à 200 % de sa taille entre l'entrée et la sortie de l'écran).
  const REGLAGES = {
    point:    { vy: 320, vx: 120, rot: 0,  zoom: 1.3 },
    triangle: { vy: 240, vx: 110, rot: 50, zoom: 0.9 },
    anneau:   { vy: 260, vx: 140, rot: 0,  zoom: 1.0 },
    disque:   { vy: 200, vx: 100, rot: 0,  zoom: 0.9 },
  };
  // Formes « ancrées » (classe ancre : le rond gris et le cercle rouge en haut à droite des pages) :
  // elles restent dans leur coin, à leur taille normale en haut de page, et grandissent en descendant.
  const ANCRE = { anneau: 1.4, disque: 1.1 };   // 1.4 = jusqu'à 2,6 fois la taille, 1.1 = 2,1 fois
  // Formes « géantes » (classe geant : l'anneau sous les cartes et le rond gris de la galerie) : leur diamètre grandit
  // jusqu'à GEANT fois la largeur de la page, autour de leur centre, sans épaissir le trait.
  const GEANT = 1;

  // Formes du fond (enfants directs d'une section) et formes d'illustration de la charte
  // (dans un cadre) : ces dernières bougent moins pour rester dans leur cadre.
  const fond = [...document.querySelectorAll('section > .forme')];
  const cadres = [...document.querySelectorAll('.vis > .forme, .forme-demo .zone > *')];
  if (!fond.length && !cadres.length) return;

  const type = el => {
    if (el.tagName.toLowerCase() === 'svg' || el.querySelector('svg, polygon')) return 'triangle';
    if (el.classList.contains('point')) return 'point';
    const st = el.getAttribute('style') || '';
    if (el.classList.contains('anneau') || /border:/.test(st)) return 'anneau';
    return 'disque';
  };

  const items = [...fond.map(el => [el, 1]), ...cadres.map(el => [el, 0.18])].map(([el, force], i) => {
    const r = REGLAGES[type(el)];
    const sens = i % 2 ? -1 : 1;                  // une forme sur deux part dans l'autre sens
    if (el.classList.contains('geant')) {
      return { el, section: el.closest('section') || el.parentElement, visible: false, geant: true,
               orig: el.getAttribute('style') || '' };
    }
    if (el.classList.contains('ancre')) {
      return { el, section: el.closest('section') || el.parentElement, visible: false, ancre: true,
               zoom: ANCRE[type(el)] || 1.1 };
    }
    return {
      el, section: el.closest('section') || el.parentElement, visible: false,
      vy: r.vy * sens * force,
      vx: r.vx * (i % 3 === 0 ? 1 : -1) * sens * force,
      rot: r.rot * sens,
      zoom: r.zoom * (force < 1 ? 0.35 : 1),
    };
  });

  let attente = false;
  const maj = () => {
    attente = false;
    const h = innerHeight, y = scrollY;
    const yMax = Math.max(1, document.documentElement.scrollHeight - h);
    for (const it of items) {
      if (!it.visible) continue;
      const r = it.section.getBoundingClientRect();
      // Plage de défilement pendant laquelle la section est à l'écran, limitée à ce que la page
      // permet réellement (la 1re section est déjà visible en haut, la dernière ne sort jamais).
      const debut = Math.max(0, r.top + y - h), fin = Math.min(yMax, r.top + y + r.height);
      // -1 au début de cette plage, +1 à la fin
      let p = fin > debut ? ((y - debut) / (fin - debut)) * 2 - 1 : 0;
      p = Math.max(-1, Math.min(1, p));
      if (it.geant) {
        const el = it.el;
        if (!it.base) {   // taille et centre d'origine, mesurés une fois
          it.base = { d: el.offsetWidth, cx: el.offsetLeft + el.offsetWidth / 2, cy: el.offsetTop + el.offsetHeight / 2 };
        }
        // 0 quand la section entre par le bas, 1 un peu avant qu'elle sorte par le haut
        const q = Math.max(0, Math.min(1, (p + 1) / 1.6));
        const d = it.base.d + (Math.max(it.base.d, innerWidth * GEANT) - it.base.d) * q * q;
        el.style.width = el.style.height = d.toFixed(0) + 'px';
        el.style.left = (it.base.cx - d / 2).toFixed(0) + 'px';
        el.style.top = (it.base.cy - d / 2).toFixed(0) + 'px';
        el.style.right = el.style.bottom = 'auto';
        continue;
      }
      if (it.ancre) {
        // 0 en haut de page (taille normale), 1 quand la section a fini de défiler (taille maximale)
        const q = (p + 1) / 2;
        it.el.style.transform = `scale(${Math.pow(2, it.zoom * q).toFixed(3)})`;
        continue;
      }
      it.el.style.transform =
        `translate3d(${(it.vx * p).toFixed(1)}px, ${(it.vy * p).toFixed(1)}px, 0)` +
        (it.rot ? ` rotate(${(it.rot * p).toFixed(2)}deg)` : '') +
        ` scale(${Math.pow(2, it.zoom * p).toFixed(3)})`;
    }
  };
  const demande = () => { if (!attente) { attente = true; requestAnimationFrame(maj); } };

  // On ne calcule que les formes des sections visibles à l'écran.
  const io = new IntersectionObserver(entrees => {
    for (const e of entrees) for (const it of items) if (it.section === e.target) it.visible = e.isIntersecting;
    demande();
  }, { rootMargin: '200px 0px' });
  new Set(items.map(it => it.section)).forEach(s => io.observe(s));
  for (const it of items) if (!it.geant) it.el.style.willChange = 'transform';

  addEventListener('scroll', demande, { passive: true });
  // Au redimensionnement, on remet la forme géante dans son état d'origine pour la remesurer.
  addEventListener('resize', () => {
    for (const it of items) if (it.geant && it.base) { it.el.setAttribute('style', it.orig); it.base = null; }
    demande();
  });
  demande();
})();
