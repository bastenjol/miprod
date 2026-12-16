// MiProd — les formes géométriques du fond bougent avec le défilement (effet de profondeur).
// Chaque forme glisse à sa propre vitesse et grandit au fil du défilement ; les triangles tournent légèrement.
// Désactivé si le visiteur a demandé de réduire les animations.
(() => {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const formes = [...document.querySelectorAll('section > .forme')];
  if (!formes.length) return;

  const items = formes.map((el, i) => {
    const triangle = el.tagName.toLowerCase() === 'svg';
    const point = el.classList.contains('point');
    const anneau = el.classList.contains('anneau') || /border:/.test(el.getAttribute('style') || '');
    const sens = i % 2 ? -1 : 1;                  // une forme sur deux part dans l'autre sens
    return {
      el, section: el.parentElement, visible: false,
      vy: (point ? 140 : triangle ? 90 : anneau ? 110 : 60) * sens,   // déplacement vertical max (px)
      vx: anneau ? 30 * -sens : 0,                                    // léger glissement latéral des anneaux
      rot: triangle ? 18 * sens : 0,                                  // rotation max des triangles (degrés)
      zoom: point ? 0.35 : triangle ? 0.12 : anneau ? 0.15 : 0.18,      // agrandissement : de 1 - zoom à 1 + zoom
    };
  });

  let attente = false;
  const maj = () => {
    attente = false;
    const h = innerHeight;
    for (const it of items) {
      if (!it.visible) continue;
      const r = it.section.getBoundingClientRect();
      // -1 quand la section entre par le bas, 0 au centre de l'écran, +1 quand elle sort par le haut
      let p = (h / 2 - (r.top + r.height / 2)) / ((h + r.height) / 2);
      p = Math.max(-1, Math.min(1, p));
      it.el.style.transform = `translate3d(${(it.vx * p).toFixed(1)}px, ${(it.vy * p).toFixed(1)}px, 0)` +
                              (it.rot ? ` rotate(${(it.rot * p).toFixed(2)}deg)` : '') +
                              ` scale(${(1 + it.zoom * p).toFixed(3)})`;
    }
  };
  const demande = () => { if (!attente) { attente = true; requestAnimationFrame(maj); } };

  // On ne calcule que les formes des sections visibles à l'écran.
  const io = new IntersectionObserver(entrees => {
    for (const e of entrees) for (const it of items) if (it.section === e.target) it.visible = e.isIntersecting;
    demande();
  }, { rootMargin: '100px 0px' });
  new Set(items.map(it => it.section)).forEach(s => io.observe(s));
  for (const it of items) it.el.style.willChange = 'transform';

  addEventListener('scroll', demande, { passive: true });
  addEventListener('resize', demande);
  demande();
})();
