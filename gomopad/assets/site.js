(() => {
  const html = document.documentElement, $ = (s, r = document) => [...r.querySelectorAll(s)];
  const paint = name => {
    html.className = 't-' + name;
    $('.colors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === name));
  };
  let saved; try { saved = localStorage.getItem('gomopad-color'); } catch {}
  if (['laranja', 'melancia', 'garrafa', 'fume'].includes(saved)) paint(saved);
  $('.colors button').forEach(b => b.onclick = () => { paint(b.dataset.color); try { localStorage.setItem('gomopad-color', b.dataset.color); } catch {} });

  const pad = document.querySelector('.live');
  if (pad) {
    const one = s => pad.querySelector(s);
    const light = (k, on) => one(`[data-t="${k}"]`)?.classList.toggle('on', on);
    const key = (k, on) => { one(`[data-k="${k}"]`)?.classList.toggle('on', on); light(k, on); one(`[data-m="${k}"]`)?.classList.toggle('on', on); };
    const stick = (k, x, y) => {
      const d = Math.hypot(x, y), q = d > 1 ? 1 / d : 1;
      one(`[data-s="${k}"] .knob`).setAttribute('transform', `translate(${x * q * 24} ${y * q * 24})`); light(k, d > .15);
    };
    const DIRS = ['cima', 'baixo', 'esquerda', 'direita'];
    const cross = held => {
      DIRS.forEach(d => { light(d, held.includes(d)); one(`[data-d="${d}"]`).classList.toggle('on', held.includes(d)); });
      const h = d => held.includes(d);
      one('.tilt').setAttribute('transform', `translate(${h('direita') * 2 - h('esquerda') * 2} ${h('baixo') * 2 - h('cima') * 2})`);
    };
    const at = (e, g) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(pad.getScreenCTM().inverse()); return [p.x - g.dataset.x, p.y - g.dataset.y]; };
    const hold = (el, move, end) => {
      el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); move(e); el.onpointermove = move; });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { el.onpointermove = null; end(); });
    };
    $('.k', pad).forEach(el => hold(el, () => key(el.dataset.k, true), () => key(el.dataset.k, false)));
    $('.st', pad).forEach(el => hold(el, e => { const [x, y] = at(e, el); stick(el.dataset.s, x / 40, y / 40); }, () => stick(el.dataset.s, 0, 0)));
    const dp = one('.dp');
    hold(dp, e => { const [x, y] = at(e, dp), m = Math.max(Math.abs(x), Math.abs(y)) * .45; cross(m < 5 ? [] : [y < -m && 'cima', y > m && 'baixo', x < -m && 'esquerda', x > m && 'direita'].filter(Boolean)); }, () => cross([]));

    // Um controle ligado neste computador (o GomoPad, por exemplo) também move o desenho.
    const MAP = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Select', 9: 'Start', 16: 'Menu' };
    const label = one('.say text'), dot = one('.say circle'), idle = label.textContent; let running = false, before = '';
    const tick = () => {
      const g = [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard');
      if (!g) { running = false; before = ''; label.textContent = idle; dot.setAttribute('fill', '#FFC53D'); Object.values(MAP).forEach(k => key(k, false)); cross([]); stick('ls', 0, 0); stick('rs', 0, 0); return; }
      label.textContent = pad.dataset.on; dot.setAttribute('fill', '#1E9B4B');
      const b = g.buttons.map(x => x.pressed || x.value > .1), now = b.join() + g.axes.map(v => v.toFixed(2));
      if (now !== before) { // só mexe quando algo muda, para o mouse continuar valendo
        before = now;
        for (const i in MAP) key(MAP[i], !!b[i]);
        cross(DIRS.filter((_, i) => b[12 + i]));
        const z = v => Math.abs(v) < .08 ? 0 : v;
        stick('ls', z(g.axes[0]), z(g.axes[1])); stick('rs', z(g.axes[2]), z(g.axes[3]));
      }
      requestAnimationFrame(tick);
    };
    addEventListener('gamepadconnected', () => { if (!running) { running = true; tick(); } });
  }
  const tilt = document.getElementById('tilt');
  if (tilt) { const r = document.querySelector('.rot'), turn = () => r.setAttribute('transform', `rotate(${tilt.value} 400 180)`); tilt.oninput = turn; turn(); }
})();
