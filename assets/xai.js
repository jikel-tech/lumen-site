/* JikelTech — Jikel AI : assistant, analyse d'images et de documents, voix, diagnostic par photo, génération d'images. */
(() => {
  'use strict';
  const JT = window.JT, JX = window.JTX;
  if (!JT || !JX) return;
  const { $, $$, esc, jget, jset, dayKey, toast } = JT;
  const { X, EN, MODS } = JX;
  const DAILY = 30;
  const MODES = [['chat', '💬', 'Assistant', 'Assistant'], ['doc', '📄', 'Document / image', 'Document / image'], ['photo', '📷', 'Panne en photo', 'Fault photo'], ['img', '🎨', 'Créer une image', 'Create an image']];
  const md = (s) => esc(s).replace(/```([\s\S]*?)```/g, '<pre>$1</pre>').replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^\s*[-*] (.+)$/gm, '• $1').replace(/\n/g, '<br>');

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const used = () => { const u = jget('jt_aiuse', {}); return u.d === dayKey() ? u.n : 0; };
  const bump = () => jset('jt_aiuse', { d: dayKey(), n: used() + 1 });

  MODS.ai = {
    title: () => 'Ndem Assist',
    render(el, arg) {
      let mode = 'chat', hist = jget('jt_aichat', []), file = null, busy = false, speak = false, rec = null;
      if (arg === 'photo') mode = 'photo';
      el.innerHTML = `<div class="xchips" id="aM">${MODES.map((m) => `<button type="button" class="xchip" data-m="${m[0]}">${m[1]} ${X(m[2], m[3])}</button>`).join('')}</div>
        <div class="xchat" id="aL" aria-live="polite"></div>
        <div class="xfile" id="aF" hidden></div>
        <div class="xcomposer"><button type="button" class="btn-line" id="aA" aria-label="${X('Joindre', 'Attach')}">📎</button>${SR ? `<button type="button" class="btn-line" id="aMic" aria-label="${X('Dicter', 'Dictate')}">🎤</button>` : ''}
          <textarea class="xin" id="aI" rows="1" maxlength="1500"></textarea><button type="button" class="btn-main" id="aS" aria-label="${X('Envoyer', 'Send')}">➤</button></div>
        <div class="xrow wrap"><label class="xchk"><input type="checkbox" id="aSp"> 🔊 ${X('Lire les réponses à voix haute', 'Read replies aloud')}</label><button type="button" class="btn-line" id="aClr">${X('Effacer la conversation', 'Clear chat')}</button></div>
        <input type="file" id="aFile" hidden accept="image/*,application/pdf,.txt,.csv,.md,.json">
        <p class="xmuted">${X('Jikel AI peut se tromper. N\'envoie pas de mots de passe ni de données personnelles. Limite : ' + DAILY + ' messages par jour.', 'Jikel AI can be wrong. Don\'t send passwords or personal data. Limit: ' + DAILY + ' messages a day.')}</p>`;
      const list = $('#aL', el), inp = $('#aI', el);
      const hint = () => ({ chat: X('Pose ta question tech…', 'Ask your tech question…'), doc: X('Joins une image ou un PDF, puis demande ce que tu veux…', 'Attach an image or PDF, then ask…'), photo: X('Joins la photo de la panne et décris-la…', 'Attach the fault photo and describe it…'), img: X('Décris l\'image à créer (en anglais = meilleur résultat)', 'Describe the image to create') })[mode];
      const paintModes = () => { $$('#aM .xchip', el).forEach((c) => c.classList.toggle('on', c.dataset.m === mode)); inp.placeholder = hint(); };
      const bubble = (role, html) => { const w0 = list.querySelector('.xwelcome'); if (w0) w0.remove(); const d = document.createElement('div'); d.className = 'xmsg ' + role; d.innerHTML = html; list.appendChild(d); list.scrollTop = list.scrollHeight; d.scrollIntoView({ block: 'nearest' }); return d; };
      const SUG = [['Mon téléphone est lent', 'My phone is slow'], ['Le Wi-Fi est connecté mais sans Internet', 'Wi-Fi connected but no Internet'], ['Mon PC ne démarre plus', 'My PC will not start']];
      const paintHist = () => {
        list.innerHTML = '';
        if (!hist.length) {
          const d = document.createElement('div'); d.className = 'xwelcome';
          d.innerHTML = `<h2>${X('Comment puis-je t\'aider ?', 'How can I help?')}</h2><p>${X('Décris ta panne, ou envoie une photo.', 'Describe the problem, or send a photo.')}</p><div class="xsug">${SUG.map((s) => `<button type="button" data-sug="${esc(X(s[0], s[1]))}">${esc(X(s[0], s[1]))}</button>`).join('')}</div>`;
          list.appendChild(d);
        }
        hist.forEach((m) => bubble(m.role, md(m.text)));
      };
      const save = () => jset('jt_aichat', hist.slice(-20));
      const say = (t) => { if (!speak || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[*`#]/g, '')); u.lang = EN ? 'en-GB' : 'fr-FR'; speechSynthesis.speak(u); } catch { /* ignore */ } };
      const setFile = (f) => { file = f; const b = $('#aF', el); b.hidden = !f; b.innerHTML = f ? `📎 ${esc(f.name)} <button type="button" class="btn-line" id="aFx">✕</button>` : ''; };

      async function prepFile(f) {
        if (f.size > 8 * 1024 * 1024) { toast(X('Fichier trop lourd (8 Mo max).', 'File too large (8 MB max).')); return; }
        if (f.type.startsWith('image/')) {
          const url = URL.createObjectURL(f);
          const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; }).catch(() => null);
          if (!img) { toast(X('Image illisible.', 'Unreadable image.')); return; }
          const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          setFile({ name: f.name, mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] });
        } else if (f.type === 'application/pdf') {
          if (f.size > 3 * 1024 * 1024) { toast(X('PDF trop lourd (3 Mo max).', 'PDF too large (3 MB max).')); return; }
          const buf = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
          setFile({ name: f.name, mime: 'application/pdf', data: btoa(s) });
        } else {
          const t = (await f.text()).slice(0, 6000); setFile({ name: f.name, text: t });
        }
      }

      async function send() {
        const text = inp.value.trim();
        if (busy || (!text && !file)) return;
        if (used() >= DAILY) { bubble('model', esc(X('Tu as atteint la limite du jour. Reviens demain !', 'Daily limit reached. Come back tomorrow!'))); return; }
        if (mode === 'img') {
          if (!text) return; inp.value = ''; bubble('user', esc(text));
          const seed = Math.floor(Math.random() * 1e6), src = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(text.slice(0, 300)) + '?width=768&height=768&nologo=true&seed=' + seed;
          const d = bubble('model', `<span class="xmuted">${X('Création en cours… (peut prendre 20 s)', 'Creating… (may take 20 s)')}</span>`);
          const im = new Image(); im.alt = text; im.className = 'xgen'; im.referrerPolicy = 'no-referrer';
          im.onload = () => { d.innerHTML = ''; d.appendChild(im); const a = document.createElement('a'); a.href = src; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '⬇️ ' + X('Ouvrir / enregistrer', 'Open / save'); d.appendChild(document.createElement('br')); d.appendChild(a); bump(); list.scrollTop = list.scrollHeight; };
          im.onerror = () => { d.innerHTML = esc(X('Création impossible pour le moment (service gratuit surchargé). Réessaie dans un instant.', 'Could not create the image right now (free service busy). Try again shortly.')); };
          im.src = src; return;
        }
        let msg = text || X('Analyse ce fichier.', 'Analyse this file.');
        const payload = file && file.data ? { mime: file.mime, data: file.data } : null;
        if (file && file.text) msg = msg + '\n\n[' + file.name + ']\n' + file.text;
        const shown = text + (file ? '\n📎 ' + file.name : '');
        hist.push({ role: 'user', text: shown }); bubble('user', md(shown)); inp.value = ''; inp.style.height = 'auto'; setFile(null);
        busy = true; $('#aS', el).disabled = true;
        const wait = bubble('model', `<span class="xmuted">…</span>`);
        try {
          const msgs = hist.slice(-10).map((m, i, a) => ({ role: m.role, text: i === a.length - 1 ? msg : m.text }));
          const r = await fetch('/.netlify/functions/jikel-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs, file: payload, mode: payload && mode === 'chat' ? 'doc' : mode === 'img' ? 'chat' : mode, lang: EN ? 'en' : 'fr' }) });
          if (r.status === 501) throw new Error('off');
          if (r.status === 429) throw new Error('many');
          if (!r.ok) throw new Error('err');
          const d = await r.json(); const rep = d.reply || '…';
          hist.push({ role: 'model', text: rep }); wait.innerHTML = md(rep); bump(); save(); say(rep);
        } catch (e) {
          hist.pop();
          wait.innerHTML = esc(e.message === 'off' ? X('L\'assistant n\'est pas encore activé sur ce site (clé manquante côté serveur).', 'The assistant is not enabled on this site yet (server key missing).') : e.message === 'many' ? X('Trop de messages d\'un coup. Attends quelques minutes.', 'Too many messages. Wait a few minutes.') : X('Réponse impossible : vérifie ta connexion et réessaie.', 'No answer: check your connection and retry.'));
        }
        busy = false; $('#aS', el).disabled = false; list.scrollTop = list.scrollHeight;
      }

      el.onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.sug) { inp.value = b.dataset.sug; inp.focus(); return; }
        if (b.dataset.m) { mode = b.dataset.m; paintModes(); if (mode === 'photo' || mode === 'doc') $('#aFile', el).click(); }
        else if (b.id === 'aA') $('#aFile', el).click();
        else if (b.id === 'aS') send();
        else if (b.id === 'aFx') setFile(null);
        else if (b.id === 'aClr') { hist = []; save(); paintHist(); }
        else if (b.id === 'aMic' && SR) {
          if (rec) { rec.stop(); return; }
          rec = new SR(); rec.lang = EN ? 'en-GB' : 'fr-FR'; rec.interimResults = false;
          rec.onresult = (ev) => { inp.value = (inp.value + ' ' + ev.results[0][0].transcript).trim(); };
          rec.onend = () => { rec = null; b.classList.remove('rec'); }; rec.onerror = () => { rec = null; b.classList.remove('rec'); toast(X('Micro indisponible', 'Microphone unavailable')); };
          b.classList.add('rec'); try { rec.start(); } catch { rec = null; b.classList.remove('rec'); }
        }
      };
      $('#aFile', el).onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) prepFile(f); };
      $('#aSp', el).onchange = (e) => { speak = e.target.checked; if (!speak && window.speechSynthesis) speechSynthesis.cancel(); };
      inp.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); send(); } };
      inp.oninput = () => { inp.style.height = 'auto'; inp.style.height = Math.min(140, inp.scrollHeight) + 'px'; };
      if (typeof arg === 'string' && arg.startsWith('sos:')) { mode = 'sos'; inp.value = X('Mon problème : ', 'My problem: ') + arg.slice(4) + '. ' + X('J\'ai suivi le guide sans succès.', 'I followed the guide without success.'); }
      if (mode === 'sos') { /* le mode sos n'a pas de puce : on le garde pour l'envoi */ }
      paintModes(); paintHist();
      MODS.ai.back = () => { if (window.speechSynthesis) speechSynthesis.cancel(); return false; };
    },
  };
})();
