/* JikelTech — Examens blancs, certificats de progression, diagnostic SOS intelligent (guides interactifs). */
(() => {
  'use strict';
  const JT = window.JT, JX = window.JTX;
  if (!JT || !JX) return;
  const { $, $$, esc, jget, jset, getProg, getProfile, setProfile, dayKey } = JT;
  const { X, EN, MODS, shuffle, award, normTxt, open, EP } = JX;
  const IDS = ['python', 'reseau', 'pylab', 'maintenance', 'cyber', 'linux', 'web', 'js', 'php'];
  const cache = {};
  async function getJson(name) {
    if (cache[name]) return cache[name];
    for (const nm of EN ? [name + '.en.json', name + '.json'] : [name + '.json']) {
      try { const r = await fetch('learn/' + nm); if (r.ok) { cache[name] = await r.json(); return cache[name]; } } catch { /* suivant */ }
    }
    return null;
  }
  const courses = async () => (await Promise.all(IDS.map((i) => getJson(i)))).filter((c) => c && c.chapters);
  const realCh = (c) => c.chapters.filter((x) => !x.soon);
  const doneCount = (c, g) => realCh(c).filter((x) => g.courses[c.id] && g.courses[c.id][x.id] && g.courses[c.id][x.id].done).length;

  /* ======================= EXAMENS BLANCS ======================= */
  const poolOf = (c) => realCh(c).flatMap((ch) => (ch.exercises || []).filter((e) => (e.type === 'choice' && Array.isArray(e.options)) || (e.type === 'fill' && Array.isArray(e.answer))).map((e) => ({ ...e, ch: ch.title })));
  MODS.exam = {
    title: () => X('Examens blancs', 'Mock exams'),
    async render(el) {
      el.innerHTML = `<p class="xmuted">${X('Chargement…', 'Loading…')}</p>`;
      const list = await courses(); const g = getProg(), ex = jget('jt_exams', {});
      let timer = null, state = null; const ep0 = EP.n;
      const menu = () => {
        clearInterval(timer); state = null; $('#xtitle').textContent = MODS.exam.title(); el.onclick = main;
        el.innerHTML = `<p class="xmuted">${X('Un examen mélange des questions de tout un cours, avec un chronomètre. Note de réussite : 60 %.', 'An exam mixes questions from a whole course, against the clock. Pass mark: 60%.')}</p>
          <div class="xrow wrap"><span class="xlab">${X('Questions', 'Questions')}</span><button type="button" class="xchip on" data-n="10">10</button><button type="button" class="xchip" data-n="20">20</button></div>` +
          list.map((c) => { const n = poolOf(c).length, b = ex[c.id]; return `<button type="button" class="xmenu" data-c="${esc(c.id)}" ${n < 5 ? 'disabled' : ''}><span>${esc(c.emoji || '📘')}</span><b>${esc(c.title)}<small>${n} ${X('questions disponibles', 'questions available')}${b ? ' · ' + X('Meilleur : ', 'Best: ') + b.best + '%' : ''}</small></b><i>›</i></button>`; }).join('');
      };
      MODS.exam.back = () => { if (state) { menu(); return true; } return false; };
      let N = 10;
      const run = (c) => {
        const qs = shuffle(poolOf(c)).slice(0, Math.min(N, poolOf(c).length));
        state = { i: 0, ok: 0, left: qs.length * 45, wrong: [] };
        const finish = () => {
          clearInterval(timer); const pct = Math.round((state.ok / qs.length) * 100), pass = pct >= 60, b = ex[c.id] || { best: 0, n: 0 };
          ex[c.id] = { best: Math.max(b.best, pct), n: b.n + 1, last: dayKey() }; jset('jt_exams', ex);
          const xp = pass ? award('exam-' + c.id, 20, X('Examen blanc : ', 'Mock exam: ') + c.title) : 0;
          el.innerHTML = `<div class="xres"><span>${pass ? '🎓' : '📖'}</span><h3>${pct}%</h3><p>${state.ok}/${qs.length} · ${pass ? X('Réussi !', 'Passed!') : X('Pas encore : relis le cours et réessaie.', 'Not yet: review the course and retry.')}${xp ? ' +' + xp + ' XP' : ''}</p></div>
            ${state.wrong.length ? `<h3 class="xh">${X('À revoir', 'To review')}</h3>${state.wrong.map((w) => `<div class="xwrong"><b>${esc(w.q)}</b><p>✔ ${esc(w.a)}</p>${w.why ? `<small>${esc(w.why)}</small>` : ''}<small class="xmuted">${esc(w.ch)}</small></div>`).join('')}` : ''}
            <div class="xrow wrap"><button type="button" class="btn-main" data-c="${esc(c.id)}">${X('Recommencer', 'Retry')}</button><button type="button" class="btn-line" data-c="menu">${X('Menu', 'Menu')}</button></div>`;
          state = null; el.onclick = main;
        };
        const show = () => {
          if (state.i >= qs.length) return finish();
          const q = qs[state.i];
          el.innerHTML = `<div class="xk">${state.i + 1}/${qs.length} · ⏱ <b id="exT">${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, '0')}</b></div><h3 class="xq">${esc(q.q)}</h3>` +
            (q.type === 'choice' ? q.options.map((o, k) => `<button type="button" class="xopt" data-k="${k}">${esc(o)}</button>`).join('') : `<form id="exF" class="xrow"><input class="xin" id="exI" autocomplete="off" autocapitalize="off"><button class="btn-main" type="submit">OK</button></form>`);
          const done = (ok) => { if (ok) state.ok++; else state.wrong.push({ q: q.q, a: q.type === 'choice' ? q.options[q.answer] : q.answer[0], why: q.why, ch: q.ch }); state.i++; };
          if (q.type === 'choice') {
            el.onclick = (e) => { const b = e.target.closest('.xopt'); if (!b || b.disabled) return; $$('.xopt', el).forEach((x) => { x.disabled = true; }); const k = +b.dataset.k; $$('.xopt', el)[q.answer].classList.add('good'); if (k !== q.answer) b.classList.add('bad'); setTimeout(() => { if (ep0 !== EP.n || !state) return; done(k === q.answer); show(); }, 700); };
          } else {
            el.onclick = null; $('#exI', el).focus();
            $('#exF', el).onsubmit = (e) => { e.preventDefault(); const v = normTxt($('#exI', el).value).replace(/\s+/g, ' ').trim(); done(q.answer.some((a) => normTxt(a).replace(/\s+/g, ' ').trim() === v)); show(); };
          }
        };
        clearInterval(timer);
        timer = setInterval(() => { if (!state || ep0 !== EP.n) return clearInterval(timer); state.left--; const t = $('#exT', el); if (t) t.textContent = Math.floor(state.left / 60) + ':' + String(Math.max(0, state.left) % 60).padStart(2, '0'); if (state.left <= 0) { for (let k = state.i; k < qs.length; k++) state.wrong.push({ q: qs[k].q, a: qs[k].type === 'choice' ? qs[k].options[qs[k].answer] : qs[k].answer[0], why: qs[k].why, ch: qs[k].ch }); finish(); } }, 1000);
        show();
      };
      const main = (e) => {
        const n = e.target.closest('[data-n]'), c = e.target.closest('[data-c]');
        if (n) { N = +n.dataset.n; $$('[data-n]', el).forEach((x) => x.classList.toggle('on', x === n)); }
        else if (c) { if (c.dataset.c === 'menu') menu(); else run(list.find((x) => x.id === c.dataset.c)); }
      };
      menu();
    },
  };

  /* ======================= CERTIFICATS ======================= */
  const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(16).toUpperCase().padStart(8, '0'); };
  function drawCert(canvas, name, title, date, code, emoji) {
    const W = 1600, H = 1130; canvas.width = W; canvas.height = H; const x = canvas.getContext('2d');
    x.fillStyle = '#0B0F0D'; x.fillRect(0, 0, W, H);
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(127,255,176,.16)'); gr.addColorStop(1, 'rgba(127,255,176,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#7FFFB0'; x.lineWidth = 6; x.strokeRect(50, 50, W - 100, H - 100); x.lineWidth = 2; x.strokeRect(74, 74, W - 148, H - 148);
    x.textAlign = 'center'; x.fillStyle = '#7FFFB0'; x.font = '700 58px Georgia,serif'; x.fillText('JikelTech', W / 2, 190);
    x.fillStyle = '#B9B6AC'; x.font = '400 34px sans-serif'; x.fillText(EN ? 'CERTIFICATE OF PROGRESS' : 'CERTIFICAT DE PROGRESSION', W / 2, 260);
    x.fillStyle = '#ECE9DF'; x.font = '400 40px sans-serif'; x.fillText(EN ? 'This certifies that' : 'Ce certificat atteste que', W / 2, 380);
    x.fillStyle = '#FFFFFF'; let fs = 100; x.font = `700 ${fs}px Georgia,serif`; while (x.measureText(name).width > W - 300 && fs > 40) { fs -= 4; x.font = `700 ${fs}px Georgia,serif`; } x.fillText(name, W / 2, 500);
    x.fillStyle = '#ECE9DF'; x.font = '400 40px sans-serif'; x.fillText(EN ? 'has completed all chapters of the course' : 'a terminé tous les chapitres du cours', W / 2, 600);
    x.fillStyle = '#7FFFB0'; x.font = '700 72px sans-serif'; x.fillText((emoji ? emoji + '  ' : '') + title, W / 2, 720);
    x.fillStyle = '#B9B6AC'; x.font = '400 32px sans-serif'; x.fillText((EN ? 'Issued on ' : 'Délivré le ') + date + '  ·  ' + (EN ? 'Code ' : 'Code ') + code, W / 2, 860);
    x.font = '400 26px sans-serif'; x.fillText(EN ? 'Learning certificate from the JikelTech app — not an official diploma.' : 'Attestation d\'apprentissage de l\'application JikelTech — ce n\'est pas un diplôme officiel.', W / 2, 1000);
    x.fillText('jikeltech.netlify.app', W / 2, 1040);
  }
  MODS.certs = {
    title: () => X('Certificats de progression', 'Progress certificates'),
    async render(el) {
      el.innerHTML = `<p class="xmuted">${X('Chargement…', 'Loading…')}</p>`;
      const list = await courses(); const g = getProg(), certs = jget('jt_certs', {});
      const home = () => {
        $('#xtitle').textContent = MODS.certs.title(); MODS.certs.back = null;
        el.innerHTML = `<p class="xmuted">${X('Termine tous les chapitres d\'un cours pour recevoir son certificat, à télécharger et partager.', 'Finish every chapter of a course to get its certificate, to download and share.')}</p>` +
          list.map((c) => { const t = realCh(c).length, d = doneCount(c, g), ok = d >= t && t > 0; return `<div class="xcert ${ok ? 'ok' : ''}"><span>${esc(c.emoji || '📘')}</span><div><b>${esc(c.title)}</b><div class="xbar2"><i style="width:${t ? Math.round((d / t) * 100) : 0}%"></i></div><small>${d}/${t} ${X('chapitres', 'chapters')}</small></div>${ok ? `<button type="button" class="btn-main" data-c="${esc(c.id)}">🏅 ${X('Voir', 'View')}</button>` : '<span class="xlock">🔒</span>'}</div>`; }).join('');
      };
      const show = (c) => {
        const p = getProfile(); MODS.certs.back = () => { home(); return true; };
        if (!p.name) {
          el.innerHTML = `<p class="xmuted">${X('Quel nom doit apparaître sur le certificat ?', 'Which name should appear on the certificate?')}</p><form id="cN" class="xrow"><input class="xin" id="cNi" maxlength="24" placeholder="${X('Ton nom', 'Your name')}"><button class="btn-main" type="submit">OK</button></form>`;
          $('#cN', el).onsubmit = (e) => { e.preventDefault(); const v = $('#cNi', el).value.trim(); if (v) { setProfile({ name: v }); show(c); } };
          return;
        }
        const k = c.id; if (!certs[k]) { certs[k] = { date: new Date().toLocaleDateString(EN ? 'en-GB' : 'fr-FR'), code: hash(p.name + c.id + dayKey()) }; jset('jt_certs', certs); }
        el.innerHTML = `<div class="xcenter"><canvas id="cvC" class="xcert-cv"></canvas></div><div class="xrow wrap"><button type="button" class="btn-main" id="cDl">⬇️ ${X('Télécharger (PNG)', 'Download (PNG)')}</button><button type="button" class="btn-line" id="cSh">↗ ${X('Partager', 'Share')}</button></div>`;
        const cv = $('#cvC', el); drawCert(cv, p.name, c.title, certs[k].date, certs[k].code, c.emoji);
        $('#cDl', el).onclick = () => { const a = document.createElement('a'); a.download = 'certificat-jikeltech-' + c.id + '.png'; a.href = cv.toDataURL('image/png'); a.click(); };
        $('#cSh', el).onclick = async () => {
          try { const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png')); const f = new File([blob], 'certificat.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'JikelTech', text: X('Mon certificat JikelTech : ' + c.title, 'My JikelTech certificate: ' + c.title) }); else await navigator.share({ title: 'JikelTech', text: X('J\'ai terminé le cours « ' + c.title + ' » sur JikelTech !', 'I finished the "' + c.title + '" course on JikelTech!'), url: 'https://jikeltech.netlify.app' }); } catch { JT.toast(X('Télécharge l\'image pour la partager.', 'Download the image to share it.')); }
        };
      };
      el.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) show(list.find((x) => x.id === b.dataset.c)); };
      home();
    },
  };

  /* ======================= SOS : DIAGNOSTIC INTELLIGENT ======================= */
  const STOP = new Set('le la les un une des de du et ou en au aux mon ma mes ton ta est pas ne se ca ce qui que sur dans pour par avec je tu il elle on mais plus tres the a an of and or my is not on in to it'.split(' '));
  const toks = (s) => normTxt(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
  const stem = (w) => w.replace(/(ement|ions|ion|ent|es|s|ing|ed)$/, '');
  MODS.sosdiag = {
    title: () => X('Diagnostic intelligent', 'Smart diagnosis'),
    async render(el, arg) {
      const list = (await getJson('sos')) || [];
      const home = () => {
        MODS.sosdiag.back = null; $('#xtitle').textContent = MODS.sosdiag.title();
        el.innerHTML = `<p class="xmuted">${X('Décris ta panne avec tes mots : je trouve le guide qui correspond.', 'Describe your problem in your own words: I\'ll find the matching guide.')}</p>
          <textarea class="xin" id="dQ" rows="3" maxlength="300" placeholder="${X('Ex : mon téléphone chauffe et se décharge vite', 'E.g. my phone gets hot and drains fast')}"></textarea>
          <div class="xrow wrap"><button type="button" class="btn-main" id="dGo">🔎 ${X('Trouver', 'Find')}</button><button type="button" class="btn-line" data-xo="ai" data-arg="photo">📷 ${X('Par photo', 'By photo')}</button></div><div id="dR"></div>
          <h3 class="xh">${X('Tous les guides', 'All guides')}</h3>${list.map((g) => `<button type="button" class="xmenu" data-g="${esc(g.id)}"><span>${esc(g.emoji || '🛠️')}</span><b>${esc(g.title)}</b><i>›</i></button>`).join('')}`;
        $('#dGo', el).onclick = () => {
          const q = toks($('#dQ', el).value).map(stem); const out = $('#dR', el);
          if (!q.length) { out.innerHTML = ''; return; }
          const scored = list.map((g) => { const hay = toks([g.title, (g.tags || []).join(' '), (g.tags || []).join(' '), g.intro, (g.steps || []).map((s) => s.t + ' ' + s.d).join(' ')].join(' ')).map(stem); const set = new Set(hay); const titleSet = new Set(toks(g.title + ' ' + (g.tags || []).join(' ')).map(stem)); let sc = 0; q.forEach((w) => { if (titleSet.has(w)) sc += 3; else if (set.has(w)) sc += 1; }); return { g, sc }; }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 3);
          out.innerHTML = scored.length ? `<h3 class="xh">${X('Guides conseillés', 'Suggested guides')}</h3>` + scored.map((x) => `<button type="button" class="xmenu" data-g="${esc(x.g.id)}"><span>${esc(x.g.emoji || '🛠️')}</span><b>${esc(x.g.title)}</b><i>›</i></button>`).join('') : `<p class="xmuted">${X('Aucun guide ne correspond. Demande à Jikel AI :', 'No guide matches. Ask Jikel AI:')}</p><button type="button" class="btn-main" data-xo="ai" data-arg="sos:${esc($('#dQ', el).value.slice(0, 200))}">🤖 ${X('Demander à Jikel AI', 'Ask Jikel AI')}</button>`;
        };
      };
      const guide = (g) => {
        let i = 0; MODS.sosdiag.back = () => { home(); return true; }; $('#xtitle').textContent = g.title;
        const step = () => {
          if (i >= g.steps.length) { el.innerHTML = `<div class="xres"><span>🤔</span><h3>${X('Toujours pas résolu ?', 'Still not solved?')}</h3><p>${X('Décris-moi ce que tu as déjà essayé.', 'Tell me what you already tried.')}</p></div><div class="xrow wrap"><button type="button" class="btn-main" data-xo="ai" data-arg="sos:${esc(g.title)}">🤖 ${X('Demander à Jikel AI', 'Ask Jikel AI')}</button><button type="button" class="btn-line" id="gR">${X('Revoir le guide', 'Restart')}</button></div>`; $('#gR', el).onclick = () => { i = 0; step(); }; return; }
          const s = g.steps[i];
          el.innerHTML = `${i === 0 && g.intro ? `<p class="xmuted">${esc(g.intro)}</p>` : ''}${i === 0 && g.warn ? `<p class="xtip">⚠️ ${esc(g.warn)}</p>` : ''}<div class="xk">${X('Étape', 'Step')} ${i + 1}/${g.steps.length}</div><h3 class="xq">${esc(s.t)}</h3><p class="xstep">${esc(s.d)}</p>
            <div class="xrow wrap"><button type="button" class="btn-main" id="gOk">✅ ${X('C\'est réglé', 'Fixed')}</button><button type="button" class="btn-line" id="gNo">${X('Pas encore → étape suivante', 'Not yet → next step')}</button></div>${i > 0 ? `<button type="button" class="back-btn" id="gPv">← ${X('Étape précédente', 'Previous step')}</button>` : ''}`;
          $('#gOk', el).onclick = () => { const xp = award('sos-' + g.id, 5, X('SOS résolu : ', 'SOS fixed: ') + g.title); el.innerHTML = `<div class="xres"><span>🎉</span><h3>${X('Super !', 'Great!')}</h3><p>${X('Problème réglé.', 'Problem solved.')}${xp ? ' +' + xp + ' XP' : ''}</p></div><button type="button" class="btn-line" id="gB">${X('Autres guides', 'Other guides')}</button>`; $('#gB', el).onclick = home; };
          $('#gNo', el).onclick = () => { i++; step(); };
          const pv = $('#gPv', el); if (pv) pv.onclick = () => { i--; step(); };
        };
        step();
      };
      el.onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) guide(list.find((x) => x.id === b.dataset.g)); };
      home();
    },
  };
})();
