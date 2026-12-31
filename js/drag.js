// Arrastar e soltar com dedo ou mouse. Quem tem data-drag="zona" vale como um toque ao ser solto em data-drop="zona".
// Se a peça traz data-pontas ({ponta: ação}), vale a ação da [data-ponta] mais perto dentro da zona, acesa por classes no <html> (vai-x, solta-x).
// Guarda os dados da carta no início: a tela pode ser redesenhada no meio do gesto.
export function dragging(root, run) {
  let g = null, mute = 0, raf = 0; const lit = on => document.documentElement.classList.toggle('dragging', on);
  const zone = () => { const p = 26; return [...root.querySelectorAll(`[data-drop="${g.to}"]`)].find(z => { const r = z.getBoundingClientRect(); return g.x > r.left - p && g.x < r.right + p && g.y > r.top - p && g.y < r.bottom + p; }); };
  const raiz = document.documentElement.classList, light = (c, k, on) => raiz.toggle(c + '-' + k, on);
  const near = z => { let best = null, m = Infinity; for (const p of z?.querySelectorAll('[data-ponta]') || []) { if (!(p.dataset.ponta in g.ends)) continue; const r = p.getBoundingClientRect(), d = Math.hypot(g.x - r.left - r.width / 2, g.y - r.top - r.height / 2); if (d < m) { m = d; best = p.dataset.ponta; } } return best; };
  const place = () => { g.el.style.left = g.x - g.dx + 'px'; g.el.style.top = g.y - g.dy + 'px'; const z = zone(); if (g.ends) { const k = near(z); if (k !== g.k) { if (g.k) light('solta', g.k, false); if (k) light('solta', k, true); g.k = k; } return; } if (z !== g.z) { g.z?.classList.remove('over-me'); z?.classList.add('over-me'); g.z = z; } };
  // perto da borda a página rola, para alcançar a mesa quando a mão é grande
  const roll = () => { if (!g?.el) return; const v = g.y < 110 ? -9 : g.y > innerHeight - 50 ? 9 : 0; if (v) { scrollBy(0, v); place(); } raf = requestAnimationFrame(roll); };
  const stop = () => { if (!g) return; cancelAnimationFrame(raf); g.el?.remove(); g.z?.classList.remove('over-me'); g.src?.classList.remove('lifted'); for (const k in g.ends || {}) { light('vai', k, false); light('solta', k, false); } lit(false); g = null; };
  root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-drag]'); if (g || !b || b.disabled || e.button) return; const r = b.getBoundingClientRect(); g = { id: e.pointerId, src: b, d: { ...b.dataset }, ends: b.dataset.pontas ? JSON.parse(b.dataset.pontas) : null, to: b.dataset.drag, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height }; });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY;
    if (!g.el) { if (Math.hypot(g.x - g.x0, g.y - g.y0) < 9) return; g.el = g.src.cloneNode(true); g.el.className += ' ghost'; g.el.removeAttribute('data-k'); g.el.style.width = g.w + 'px'; g.el.style.height = g.h + 'px'; document.body.append(g.el); g.src.classList.add('lifted'); lit(true); for (const k in g.ends || {}) light('vai', k, true); roll(); }
    e.preventDefault(); place();
  }, { passive: false });
  addEventListener('pointerup', e => { if (!g || e.pointerId !== g.id) return; if (!g.el) { g = null; return; } g.x = e.clientX; g.y = e.clientY; const ok = zone(), k = g.ends && near(ok), d = k ? { act: JSON.stringify(g.ends[k]) } : g.d; mute = Date.now() + 350; stop(); if (ok) run(d); });
  addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) stop(); });
  addEventListener('blur', stop);
  // o navegador ainda manda um clique depois de soltar: ignora, senão a carta sairia duas vezes
  root.addEventListener('click', e => { if (Date.now() < mute) { mute = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
