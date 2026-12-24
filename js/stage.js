/* Stage: draws the flat cluster diagram and renders a "scene" onto it.
   scene = { focus, newpod, flows, bubbles, pods }  (see lesson files). */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 960, H = 600;

  // Fixed layout in viewBox coordinates. Every lesson reuses it.
  const POS = {
    user: { x: 90, y: 125 },
    api: { x: 330, y: 125 }, etcd: { x: 430, y: 125 }, sched: { x: 530, y: 125 }, ctrl: { x: 630, y: 125 },
    k1: { x: 75, y: 440 }, p1: { x: 155, y: 440 },
    k2: { x: 385, y: 440 }, p2: { x: 465, y: 440 }, 'np-placed': { x: 550, y: 440 },
    k3: { x: 695, y: 440 }, p3: { x: 775, y: 440 },
    'np-pending': { x: 480, y: 285 },
  };
  const WORKERS = [{ cx: 170, n: 'worker-1' }, { cx: 480, n: 'worker-2' }, { cx: 790, n: 'worker-3' }];

  // 24x24 icon glyphs, drawn with stroke (see .ico in CSS)
  const ICON = {
    api: '<path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/>',
    etcd: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    sched: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5" class="fillc"/>',
    ctrl: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>',
    kubelet: '<path d="M2 12h5l2.5-6 4 12 2.5-6H22"/>',
    pod: '<g class="fillc"><rect x="6" y="5" width="5.2" height="5.2" rx="1"/><rect x="12.8" y="5" width="5.2" height="5.2" rx="1"/><rect x="2.4" y="11.6" width="5.2" height="5.2" rx="1"/><rect x="9.2" y="11.6" width="5.2" height="5.2" rx="1"/><rect x="16" y="11.6" width="5.2" height="5.2" rx="1"/></g>',
  };

  function hexPts(x, y, r) {
    return [0, 1, 2, 3, 4, 5].map(k => {
      const a = (-90 + 60 * k) * Math.PI / 180;
      return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
  }

  function hex(id, key, r, icon, label, cls) {
    const { x, y } = POS[key], s = r / 17;
    return `<g class="el ${cls || ''}" data-id="${id}" data-pos="${key}">
      <polygon class="hexp" points="${hexPts(x, y, r)}"/>
      <g class="ico" transform="translate(${x - 12 * s},${y - 12 * s}) scale(${s})">${ICON[icon]}</g>
      <text class="lbl" x="${x}" y="${y + r + 17}">${label}</text></g>`;
  }

  function user() {
    const { x, y } = POS.user;
    return `<g class="el" data-id="user" data-pos="user">
      <circle class="user-ico" cx="${x}" cy="${y - 12}" r="12"/>
      <path class="user-ico" d="M${x - 20},${y + 24} q0,-26 20,-26 q20,0 20,26 z"/>
      <text class="lbl" x="${x}" y="${y + 44}">you (kubectl)</text></g>`;
  }

  function panels() {
    const cp = `<rect class="panel-bg cp" x="240" y="30" width="480" height="200" rx="18"/>
      <text class="ptitle cp" x="262" y="58">CONTROL PLANE</text>`;
    const ws = WORKERS.map(w => `<g><rect class="panel-bg" x="${w.cx - 140}" y="340" width="280" height="210" rx="18"/>
      <text class="ptitle" x="${w.cx - 118}" y="368">${w.n.toUpperCase()}</text>
      <circle class="led" cx="${w.cx + 118}" cy="363" r="4.5"/></g>`).join('');
    const links = WORKERS.map(w => `<path class="link" d="M480,230 L${w.cx},340"/>`).join('');
    return cp + links + ws;
  }

  const svgBase = `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="Kubernetes cluster diagram">
    ${panels()}
    ${user()}
    ${hex('api', 'api', 32, 'api', 'kube-apiserver')}
    ${hex('etcd', 'etcd', 32, 'etcd', 'etcd')}
    ${hex('sched', 'sched', 32, 'sched', 'kube-scheduler')}
    ${hex('ctrl', 'ctrl', 32, 'ctrl', 'controller-mgr')}
    ${hex('k1', 'k1', 22, 'kubelet', 'kubelet')}
    ${hex('k2', 'k2', 22, 'kubelet', 'kubelet')}
    ${hex('k3', 'k3', 22, 'kubelet', 'kubelet')}
    ${hex('p1', 'p1', 30, 'pod', 'web-1', 'pod')}
    ${hex('p2', 'p2', 30, 'pod', 'web-2', 'pod')}
    ${hex('p3', 'p3', 30, 'pod', 'db-1', 'pod')}
    ${hex('np', 'np-pending', 30, 'pod', 'web-3', 'pod np-pending ghost hide')}
    ${hex('np', 'np-placed', 30, 'pod', 'web-3', 'pod np-placed hide')}
    <g id="flows"></g></svg>`;

  const point = p => typeof p === 'string' ? POS[p] : { x: p[0], y: p[1] };

  const Stage = {
    paused: false, anims: [], root: null,

    mount(root) { this.root = root; root.innerHTML = svgBase; },

    render(scene) {
      const root = this.root, svg = root.querySelector('svg');
      this.anims.forEach(a => a.cancel()); this.anims = [];
      root.querySelectorAll('.bubble').forEach(b => b.remove());
      svg.querySelector('#flows').innerHTML = '';

      const focus = scene.focus;
      svg.querySelectorAll('.el').forEach(el => {
        const inF = !focus || focus.includes(el.dataset.id);
        el.classList.toggle('dim', !inF);
        el.classList.toggle('focus', !!focus && inF && el.dataset.id !== 'user');
      });

      const np = scene.newpod; // 'pending' | 'placed' | 'running'
      svg.querySelector('.np-pending').classList.toggle('hide', np !== 'pending');
      const placed = svg.querySelector('.np-placed');
      placed.classList.toggle('hide', !(np === 'placed' || np === 'running'));
      placed.classList.toggle('ghost', np === 'placed');

      (scene.flows || []).forEach(path => this.flow(svg, path));
      (scene.bubbles || []).forEach(b => this.bubble(root, b));
      if (this.paused) this.anims.forEach(a => a.pause());
    },

    flow(svg, ids) {
      const pts = ids.map(point), g = svg.querySelector('#flows');
      g.insertAdjacentHTML('beforeend', `<path class="flowline" d="M${pts.map(p => `${p.x},${p.y}`).join(' L')}"/>`);
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', 6); c.setAttribute('class', 'packet');
      g.appendChild(c);
      const n = pts.length - 1;
      const f = pts.map((p, i) => ({ transform: `translate(${p.x}px,${p.y}px)`, offset: (i / n) * 0.8, opacity: 1 }));
      f.push({ transform: `translate(${pts[n].x}px,${pts[n].y}px)`, offset: 0.92, opacity: 1 });
      f.push({ transform: `translate(${pts[n].x}px,${pts[n].y}px)`, offset: 1, opacity: 0 });
      this.anims.push(c.animate(f, { duration: 1300 * n + 900, iterations: Infinity, easing: 'ease-in-out' }));
    },

    // tab value: [command, output]
    bubble(root, b) {
      const pos = POS[b.at], side = b.side || 'top';
      const el = document.createElement('div');
      el.className = 'bubble';
      const tr = { top: 'translate(-50%,-100%)', bottom: 'translate(-50%,0)', left: 'translate(-100%,-50%)', right: 'translate(0,-50%)' }[side];
      const off = { top: [0, -44], bottom: [0, 44], left: [-64, 0], right: [64, 0] }[side];
      el.style.left = ((pos.x + off[0] + (b.dx || 0)) / W * 100) + '%';
      el.style.top = ((pos.y + off[1] + (b.dy || 0)) / H * 100) + '%';
      el.style.transform = tr;
      const tabs = Object.keys(b.tabs);
      let cur = b.tab || tabs[0];
      const draw = () => {
        const [cmd, out] = b.tabs[cur];
        el.innerHTML = `<div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="who">${b.who}</span></div>` +
          (tabs.length > 1 ? `<div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t === cur}" class="tab ${t === cur ? 'active' : ''}" data-t="${t}">${t}</button>`).join('')}</div>` : '') +
          `<div class="body"><span class="pr">$</span><span class="cmd">${cmd}</span><span class="out">${out}</span></div>`;
        el.querySelectorAll('.tab').forEach(btn => btn.onclick = () => { cur = btn.dataset.t; draw(); });
      };
      draw();
      root.appendChild(el);
    },

    togglePause() {
      this.paused = !this.paused;
      this.anims.forEach(a => this.paused ? a.pause() : a.play());
      return this.paused;
    },
  };
  window.Stage = Stage;
})();
