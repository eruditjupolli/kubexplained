(function () {
  const $ = id => document.getElementById(id);
  const COURSE = ['Cluster anatomy', 'Anatomy of a manifest', 'Pods', 'ReplicaSets & Deployments', 'Services',
    'ConfigMaps & Secrets', 'Ingress', 'Scheduling & resources', 'Troubleshooting capstone'];
  const LESSON_IDS = ['cluster-anatomy']; // COURSE index -> lesson id; the rest are "soon"
  const find = id => window.LESSONS.find(l => l.id === id);

  const store = {
    get() { try { return JSON.parse(localStorage.getItem('kx') || '{}'); } catch { return {}; } },
    set(v) { try { localStorage.setItem('kx', JSON.stringify(v)); } catch { /* ignore */ } },
  };
  // Anything read from storage is untrusted: keep only values of the expected shape.
  const raw = store.get(), saved = { done: {}, seen: {}, theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : null };
  for (const [k, v] of Object.entries(raw.done && typeof raw.done === 'object' ? raw.done : {})) if (find(k) && v === true) saved.done[k] = true;
  for (const [k, v] of Object.entries(raw.seen && typeof raw.seen === 'object' ? raw.seen : {})) if (find(k) && Number.isInteger(v) && v >= 0 && v < 100) saved.seen[k] = v;

  // Practice is built but paused: add ?dev to the URL to preview it.
  const PRACTICE_READY = new URLSearchParams(location.search).has('dev');

  const S = { mode: 'learn', lesson: 0, step: 0, q: 0, answered: null };
  const lesson = () => find(LESSON_IDS[S.lesson]);
  const go = (mode, n) => { location.hash = `${mode}/${n}`; };

  function route() {
    const [mode, a] = location.hash.replace('#', '').split('/');
    S.mode = mode === 'practice' && PRACTICE_READY ? 'practice' : 'learn';
    S.step = 0; S.q = 0; S.answered = null;
    const n = parseInt(a, 10);
    if (n >= 0) { if (S.mode === 'learn') S.step = n; else S.q = n; }
    draw();
  }

  function drawHeader() {
    const L = lesson();
    $('mode-learn').classList.toggle('on', S.mode === 'learn');
    $('mode-practice').classList.toggle('on', S.mode === 'practice');
    $('mode-practice').disabled = !PRACTICE_READY;
    $('mode-practice').innerHTML = PRACTICE_READY ? 'Practice' : 'Practice<span class="soonb">soon</span>';
    $('lesson-btn').innerHTML = `<span class="n">${String(S.lesson + 1).padStart(2, '0')}</span>${L.title}<span class="n">▾</span>`;
    $('lesson-menu').innerHTML = COURSE.map((name, i) => {
      const ok = i < LESSON_IDS.length, done = ok && saved.done[LESSON_IDS[i]];
      return `<button data-i="${i}" class="${ok && i === S.lesson ? 'cur' : ''}" ${ok ? '' : 'disabled'}>
        <span class="n">${String(i + 1).padStart(2, '0')}</span>${name}
        <span class="tag ${done ? 'ok' : ''}">${ok ? (done ? '✓' : `${L.minutes} min`) : 'soon'}</span></button>`;
    }).join('') + `<hr><div class="foot">${Object.keys(saved.done).length} of ${COURSE.length} lessons done. Jump anywhere.</div>`;
    $('lesson-menu').querySelectorAll('button:not(:disabled)').forEach(b => b.onclick = () => { closeMenu(); go('learn', 0); });
  }

  function closeMenu() { $('lesson-menu').hidden = true; $('lesson-btn').setAttribute('aria-expanded', 'false'); }

  function status(scene) {
    const [run, pend] = scene.pods || [3, 0];
    $('status').innerHTML = `<span class="r"><i></i>${run} Pods running</span>` + (pend ? `<span class="p"><i></i>${pend} pending</span>` : '');
  }

  function strip(label, items, cur, seen, onClick) {
    $('strip').innerHTML = `<span class="lbl">${label}</span>` +
      items.map((t, i) => `<button class="pip ${i === cur ? 'on' : i <= seen ? 'seen' : ''}" data-i="${i}" aria-label="${t}"><span>${i + 1}. ${t}</span></button>`).join('');
    $('strip').querySelectorAll('.pip').forEach(b => b.onclick = () => onClick(+b.dataset.i));
  }

  function drawLearn() {
    const L = lesson(), n = L.steps.length;
    S.step = Math.max(0, Math.min(n - 1, S.step));
    const st = L.steps[S.step];
    saved.seen[L.id] = Math.max(saved.seen[L.id] || 0, S.step);
    if (S.step === n - 1) saved.done[L.id] = true;
    store.set(saved);

    status(st.scene); Stage.render(st.scene);
    strip(`Step ${S.step + 1} / ${n}`, L.steps.map(s => s.label), S.step, saved.seen[L.id], i => go('learn', i));

    const tag = st.kind === 'PROBLEM' ? 'problem' : st.kind === 'RECAP' ? 'recap' : '';
    const last = S.step === n - 1;
    $('card').innerHTML = `<div class="p-body" id="pbody"><div class="eyebrow"><span>STEP ${S.step + 1} OF ${n}</span><span class="tag ${tag}">${st.kind}</span></div>
      <h2>${st.title}</h2>
      <p class="lead">${st.text}</p>
      <div class="key"><small>KEY IDEA</small>${st.key}</div>
      ${st.facts && st.facts.length ? `<div class="facts-h">GOOD TO KNOW</div><ul class="facts">${st.facts.map(f => `<li>${f}</li>`).join('')}</ul>` : ''}
      <div class="docs">Source: <a href="${L.docs.url}" target="_blank" rel="noopener noreferrer">${L.docs.label} ↗</a></div></div>
      <div class="p-foot"><div class="nav"><button class="btn" id="back" aria-label="Previous step" ${S.step === 0 ? 'disabled' : ''}>←</button>
        <button class="btn cta" id="next">${!last ? `Next: ${L.steps[S.step + 1].label} →` : PRACTICE_READY ? 'Try Practice →' : 'Replay lesson ↺'}</button></div>
      <div class="hints"><kbd>←</kbd> <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause</div></div>`;
    $('back').onclick = () => go('learn', S.step - 1);
    $('next').onclick = () => !last ? go('learn', S.step + 1) : go(PRACTICE_READY ? 'practice' : 'learn', 0);
  }

  function drawPractice() {
    const L = lesson(), n = L.practice.length;
    S.q = Math.max(0, Math.min(n - 1, S.q));
    const q = L.practice[S.q], a = S.answered, solved = a !== null && q.options[a].ok;
    status(q.scene); Stage.render(q.scene);
    strip(`Question ${S.q + 1} / ${n}`, L.practice.map(p => p.title), S.q, S.q, i => go('practice', i));

    $('card').innerHTML = `<div class="p-body"><div class="eyebrow"><span>PRACTICE</span><span class="tag">Q${S.q + 1} / ${n}</span></div>
      <h2>${q.title}</h2><p class="lead">${q.prompt}</p>
      ${q.options.map((o, i) => `<button class="opt ${a === i ? (o.ok ? 'right' : 'wrong') : (solved && o.ok ? 'right' : '')}" data-i="${i}" ${solved ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${o.t}</span></button>`).join('')}
      ${a !== null ? `<div class="why ${q.options[a].ok ? 'right' : 'wrong'}">${q.options[a].ok ? '✓ ' : '✗ '}${q.options[a].why}</div>` : ''}
      <div class="docs">Stuck? <a href="#learn/${q.review}">Review the lesson step</a></div></div>
      <div class="p-foot"><div class="nav"><button class="btn" id="retry" aria-label="Reset" ${a === null ? 'disabled' : ''}>↺</button>
        <button class="btn cta" id="nextq" ${solved ? '' : 'disabled'}>${S.q < n - 1 ? 'Next question →' : 'Back to lesson'}</button></div></div>`;
    $('card').querySelectorAll('.opt').forEach(b => b.onclick = () => { S.answered = +b.dataset.i; drawPractice(); });
    $('retry').onclick = () => { S.answered = null; drawPractice(); };
    $('nextq').onclick = () => { S.answered = null; S.q < n - 1 ? go('practice', S.q + 1) : go('learn', 0); };
  }

  function draw() {
    drawHeader();
    S.mode === 'learn' ? drawLearn() : drawPractice();
    const pb = $('card').querySelector('.p-body'); if (pb) pb.scrollTop = 0;
    $('pause').textContent = Stage.paused ? '▶' : '❚❚';
  }

  Stage.mount($('stage'));
  $('mode-learn').onclick = () => go('learn', 0);
  $('mode-practice').onclick = () => go('practice', 0);
  $('replay').onclick = () => { S.answered = null; draw(); };
  $('pause').onclick = () => { Stage.togglePause(); $('pause').textContent = Stage.paused ? '▶' : '❚❚'; };
  $('lesson-btn').onclick = e => {
    e.stopPropagation();
    const m = $('lesson-menu'); m.hidden = !m.hidden; $('lesson-btn').setAttribute('aria-expanded', String(!m.hidden));
  };
  document.addEventListener('click', e => { if (!e.target.closest('.picker')) closeMenu(); });
  $('theme').onclick = () => {
    const d = document.documentElement;
    d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; saved.theme = d.dataset.theme; store.set(saved);
  };
  if (saved.theme) document.documentElement.dataset.theme = saved.theme; // validated above
  document.addEventListener('keydown', e => {
    if (S.mode !== 'learn') return;
    if (e.key === 'ArrowRight') go('learn', Math.min(lesson().steps.length - 1, S.step + 1));
    else if (e.key === 'ArrowLeft') go('learn', Math.max(0, S.step - 1));
    else if (e.key.toLowerCase() === 'r') draw();
    else if (e.key === ' ') { e.preventDefault(); $('pause').click(); }
  });
  window.addEventListener('hashchange', route);
  route();
})();
