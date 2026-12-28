/* JikelTech — Outils numériques (sous-réseaux, QR codes, convertisseur, test de connexion, mots de passe) et Human Arena (jeux). */
(() => {
  'use strict';
  const JT = window.JT, JX = window.JTX;
  if (!JT || !JX) return;
  const { $, $$, esc, jget, jset, dayKey } = JT;
  const { X, MODS, shuffle, award, EP } = JX;
  const tr = (el, html) => { el.innerHTML = html; };

  /* ======================= OUTILS ======================= */
  const TOOLS = [
    ['subnet', '🌐', 'Calculateur de sous-réseaux IP', 'IP subnet calculator'],
    ['qr', '▦', 'Générateur de QR codes', 'QR code generator'],
    ['conv', '🔄', 'Convertisseur de fichiers', 'File converter'],
    ['speed', '📶', 'Testeur de connexion Internet', 'Internet connection tester'],
    ['pwd', '🔐', 'Vérificateur de mots de passe', 'Password checker'],
  ];
  MODS.tools = {
    title: () => X('Outils numériques', 'Digital tools'),
    render(el) {
      let sub = null, home0 = null;
      const home = () => {
        sub = null; $('#xtitle').textContent = MODS.tools.title(); el.onclick = menuClick; el.oninput = null;
        tr(el, `<p class="xmuted">${X('Tout se passe sur ton téléphone : rien n\'est envoyé.', 'Everything runs on your phone: nothing is uploaded.')}</p>` +
          TOOLS.map((t) => `<button type="button" class="xmenu" data-t="${t[0]}"><span>${t[1]}</span><b>${X(t[2], t[3])}</b><i>›</i></button>`).join(''));
      };
      MODS.tools.back = () => { if (sub) { home(); return true; } return false; };
      const menuClick = (e) => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        sub = b.dataset.t; const t = TOOLS.find((x) => x[0] === sub);
        $('#xtitle').textContent = X(t[2], t[3]);
        el.innerHTML = ''; el.onclick = null; el.oninput = null; T_[sub](el);
      };
      home0 = home;
      home();
      if (MODS.tools.start) { const s = MODS.tools.start; MODS.tools.start = null; el.querySelector(`[data-t="${s}"]`)?.click(); }
    },
  };

  const T_ = {};

  /* ---- 1. Sous-réseaux IPv4 ---- */
  T_.subnet = (el) => {
    tr(el, `<label class="xlab">${X('Adresse IP', 'IP address')}</label><input class="xin" id="sIp" inputmode="decimal" value="192.168.1.10" autocomplete="off">
      <label class="xlab">${X('Masque ou préfixe (ex : /24 ou 255.255.255.0)', 'Mask or prefix (e.g. /24 or 255.255.255.0)')}</label><input class="xin" id="sMask" value="/24" autocomplete="off">
      <div id="sOut" class="xout"></div>`);
    const toInt = (s) => { const p = s.trim().split('.'); if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return ((+p[0] << 24) >>> 0) + (+p[1] << 16) + (+p[2] << 8) + +p[3]; };
    const toIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const run = () => {
      const ip = toInt($('#sIp', el).value); let m = $('#sMask', el).value.trim(), pre = null;
      if (/^\/?\d{1,2}$/.test(m)) pre = +m.replace('/', ''); else { const mi = toInt(m); if (mi !== null) { const b = mi.toString(2).padStart(32, '0'); if (/^1*0*$/.test(b)) pre = b.indexOf('0') < 0 ? 32 : b.indexOf('0'); } }
      const out = $('#sOut', el);
      if (ip === null || pre === null || pre > 32) { out.innerHTML = `<p class="xerr">${X('IP ou masque invalide.', 'Invalid IP or mask.')}</p>`; return; }
      const mask = pre === 0 ? 0 : (0xffffffff << (32 - pre)) >>> 0, net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
      const hosts = pre >= 31 ? (pre === 32 ? 1 : 2) : Math.pow(2, 32 - pre) - 2;
      const first = pre >= 31 ? net : net + 1, last = pre >= 31 ? bc : bc - 1, o = ip >>> 24;
      const cls = o < 128 ? 'A' : o < 192 ? 'B' : o < 224 ? 'C' : o < 240 ? 'D' : 'E';
      const priv = o === 10 || (o === 172 && ((ip >>> 16) & 255) >= 16 && ((ip >>> 16) & 255) <= 31) || (o === 192 && ((ip >>> 16) & 255) === 168);
      const rows = [
        [X('Adresse réseau', 'Network address'), toIp(net)], [X('Diffusion (broadcast)', 'Broadcast'), toIp(bc)], [X('Masque', 'Mask'), toIp(mask) + ' (/' + pre + ')'],
        [X('Masque inverse', 'Wildcard'), toIp(~mask >>> 0)], [X('Première machine', 'First host'), toIp(first)], [X('Dernière machine', 'Last host'), toIp(last)],
        [X('Machines utilisables', 'Usable hosts'), hosts.toLocaleString()], [X('Classe', 'Class'), cls + (priv ? X(' · adresse privée', ' · private address') : X(' · adresse publique', ' · public address'))],
        [X('IP en binaire', 'IP in binary'), ip.toString(2).padStart(32, '0').replace(/(\d{8})(?=\d)/g, '$1.')],
      ];
      out.innerHTML = rows.map((r) => `<div class="xkv"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('');
    };
    el.oninput = run; run();
  };

  /* ---- 2. QR codes ---- */
  T_.qr = async (el) => {
    tr(el, `<label class="xlab">${X('Texte ou lien (jusqu\'à 270 caractères)', 'Text or link (up to 270 characters)')}</label>
      <textarea class="xin" id="qT" rows="3" maxlength="270" placeholder="https://jikeltech.netlify.app">https://jikeltech.netlify.app</textarea>
      <div class="xcenter"><canvas id="qC" width="280" height="280"></canvas></div><p class="xerr" id="qE"></p>
      <div class="xrow wrap"><button type="button" class="btn-main" id="qD">⬇️ ${X('Télécharger (PNG)', 'Download (PNG)')}</button></div>`);
    if (!window.JTQR) await new Promise((ok) => { const s = document.createElement('script'); s.src = 'assets/qr.js?v=27'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
    const run = () => { const t = $('#qT', el).value; const ok = t && window.JTQR && window.JTQR.draw($('#qC', el), t, 560); $('#qE', el).textContent = !t ? '' : ok ? '' : X('Texte trop long ou générateur indisponible.', 'Text too long or generator unavailable.'); if (!ok) { const c = $('#qC', el); c.getContext('2d').clearRect(0, 0, c.width, c.height); } };
    el.oninput = run; run();
    $('#qD', el).onclick = () => { const a = document.createElement('a'); a.download = 'qr-jikeltech.png'; a.href = $('#qC', el).toDataURL('image/png'); a.click(); };
  };

  /* ---- 3. Convertisseur de fichiers ---- */
  T_.conv = (el) => {
    tr(el, `<p class="xmuted">${X('Images : PNG, JPG, WebP. Données : JSON ↔ CSV. Le fichier ne quitte pas ton téléphone.', 'Images: PNG, JPG, WebP. Data: JSON ↔ CSV. The file never leaves your phone.')}</p>
      <input type="file" id="cF" class="xin" accept="image/*,.json,.csv,.txt">
      <div id="cO" class="xout"></div>`);
    const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    const csvToJson = (t) => { const rows = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ',' || c === ';') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); rows.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f.replace(/\r$/, '')); rows.push(r); } const h = rows.shift() || []; return rows.filter((x) => x.some((y) => y !== '')).map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] ?? '']))); };
    const jsonToCsv = (a) => { if (!Array.isArray(a)) a = [a]; const keys = [...new Set(a.flatMap((o) => Object.keys(o || {})))]; const q = (v) => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [keys.join(','), ...a.map((o) => keys.map((k) => q((o || {})[k])).join(','))].join('\n'); };
    $('#cF', el).onchange = async (e) => {
      const f = e.target.files[0], out = $('#cO', el); if (!f) return;
      if (f.size > 15 * 1024 * 1024) { out.innerHTML = `<p class="xerr">${X('Fichier trop lourd (15 Mo maximum).', 'File too large (15 MB max).')}</p>`; return; }
      const base = f.name.replace(/\.[^.]+$/, '');
      if (f.type.startsWith('image/')) {
        const url = URL.createObjectURL(f); const img = new Image();
        img.onload = () => {
          out.innerHTML = `<p class="xmuted">${img.naturalWidth}×${img.naturalHeight}</p>
            <div class="xrow wrap"><select id="cFmt" class="xin"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select>
            <select id="cSz" class="xin"><option value="1">${X('Taille d\'origine', 'Original size')}</option><option value="0.5">50 %</option><option value="0.25">25 %</option></select></div>
            <label class="xlab">${X('Qualité', 'Quality')} <b id="cQv">85</b>%</label><input type="range" id="cQ" min="30" max="100" value="85" style="width:100%">
            <button type="button" class="btn-main" id="cGo">⬇️ ${X('Convertir et télécharger', 'Convert and download')}</button><p class="xmuted" id="cI"></p>`;
          $('#cQ', out).oninput = () => { $('#cQv', out).textContent = $('#cQ', out).value; };
          $('#cGo', out).onclick = () => {
            const k = +$('#cSz', out).value, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
            const x = c.getContext('2d'); const type = $('#cFmt', out).value; if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height);
            c.toBlob((b) => { if (!b) { $('#cI', out).textContent = X('Conversion impossible.', 'Conversion failed.'); return; } dl(b, base + '.' + type.split('/')[1].replace('jpeg', 'jpg')); $('#cI', out).textContent = Math.round(f.size / 1024) + ' Ko → ' + Math.round(b.size / 1024) + ' Ko'; }, type, +$('#cQ', out).value / 100);
          };
        };
        img.onerror = () => { out.innerHTML = `<p class="xerr">${X('Image illisible.', 'Unreadable image.')}</p>`; };
        img.src = url;
        return;
      }
      const t = await f.text();
      try {
        if (/\.json$/i.test(f.name)) { const csv = jsonToCsv(JSON.parse(t)); out.innerHTML = `<button type="button" class="btn-main" id="cGo">⬇️ JSON → CSV</button>`; $('#cGo', out).onclick = () => dl(new Blob(['﻿' + csv], { type: 'text/csv' }), base + '.csv'); }
        else if (/\.(csv|txt)$/i.test(f.name)) { const js = JSON.stringify(csvToJson(t), null, 2); out.innerHTML = `<button type="button" class="btn-main" id="cGo">⬇️ CSV → JSON</button>`; $('#cGo', out).onclick = () => dl(new Blob([js], { type: 'application/json' }), base + '.json'); }
        else out.innerHTML = `<p class="xerr">${X('Format non pris en charge.', 'Unsupported format.')}</p>`;
      } catch { out.innerHTML = `<p class="xerr">${X('Fichier invalide.', 'Invalid file.')}</p>`; }
    };
  };

  /* ---- 4. Testeur de connexion ---- */
  T_.speed = (el) => {
    const nc = navigator.connection || {};
    tr(el, `<p class="xmuted">${X('Mesure la latence et le débit vers JikelTech (petits fichiers : peu de données mobiles).', 'Measures latency and speed to JikelTech (small files: little mobile data).')}</p>
      <div class="xkv"><span>${X('État', 'Status')}</span><b>${navigator.onLine ? '🟢 ' + X('En ligne', 'Online') : '🔴 ' + X('Hors ligne', 'Offline')}</b></div>
      ${nc.effectiveType ? `<div class="xkv"><span>${X('Type de réseau', 'Network type')}</span><b>${esc(String(nc.effectiveType).toUpperCase())}${nc.saveData ? ' · ' + X('économiseur de données', 'data saver') : ''}</b></div>` : ''}
      ${nc.downlink ? `<div class="xkv"><span>${X('Débit estimé par le navigateur', 'Browser-estimated speed')}</span><b>${nc.downlink} Mb/s</b></div>` : ''}
      <button type="button" class="btn-main" id="spGo">▶ ${X('Lancer le test', 'Start test')}</button><div id="spO" class="xout"></div>`);
    $('#spGo', el).onclick = async () => {
      const b = $('#spGo', el), o = $('#spO', el); b.disabled = true; o.innerHTML = `<p class="xmuted">${X('Test en cours…', 'Testing…')}</p>`;
      try {
        const pings = [];
        for (let i = 0; i < 5; i++) { const t = performance.now(); await fetch('manifest.json?p=' + Date.now() + i, { cache: 'no-store' }); pings.push(performance.now() - t); }
        pings.sort((a, c) => a - c); const lat = Math.round(pings[0]), med = Math.round(pings[2]), jit = Math.round(pings[4] - pings[0]);
        const t0 = performance.now(); const r = await fetch('data/wanda.json?s=' + Date.now(), { cache: 'no-store' }); const buf = await r.arrayBuffer(); const dt = (performance.now() - t0) / 1000;
        const mbps = (buf.byteLength * 8) / dt / 1e6;
        const q = lat < 120 && mbps > 3 ? ['🟢', X('Très bonne connexion', 'Very good connection')] : lat < 400 && mbps > 0.8 ? ['🟡', X('Connexion correcte : OK pour les pages et la musique', 'Decent connection: fine for pages and music')] : ['🔴', X('Connexion faible : les vidéos vont ramer', 'Weak connection: videos will lag')];
        o.innerHTML = `<div class="xkv"><span>${X('Latence (ping)', 'Latency (ping)')}</span><b>${lat} ms</b></div><div class="xkv"><span>${X('Latence médiane', 'Median latency')}</span><b>${med} ms</b></div><div class="xkv"><span>${X('Instabilité (jitter)', 'Jitter')}</span><b>${jit} ms</b></div>
          <div class="xkv"><span>${X('Débit descendant (approx.)', 'Download speed (approx.)')}</span><b>${mbps.toFixed(1)} Mb/s</b></div><p class="xbig">${q[0]} ${q[1]}</p><p class="xmuted">${X('Mesure sur un petit fichier : indicatif seulement.', 'Measured on a small file: indicative only.')}</p>`;
      } catch { o.innerHTML = `<p class="xerr">${X('Test impossible : vérifie ta connexion.', 'Test failed: check your connection.')}</p>`; }
      b.disabled = false;
    };
  };

  /* ---- 5. Mots de passe ---- */
  const COMMON = ['123456', '12345678', 'password', 'azerty', 'qwerty', '000000', '111111', 'motdepasse', 'admin', 'letmein', 'iloveyou', 'abc123', 'cameroun', 'cameroon', 'kribi', 'douala', 'yaounde', 'football', 'dragon', 'monkey', 'soleil', 'bonjour', 'welcome', 'azerty123', '123456789', '1234', 'jesus', 'dieu', 'love'];
  T_.pwd = (el) => {
    tr(el, `<label class="xlab">${X('Ton mot de passe (il n\'est jamais envoyé ni gardé)', 'Your password (never sent or stored)')}</label>
      <div class="xrow"><input class="xin" id="pW" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn-line" type="button" id="pS">👁</button></div>
      <div class="xmeter"><i id="pB"></i></div><div id="pO" class="xout"></div>
      <h3 class="xh">${X('Générer un mot de passe solide', 'Generate a strong password')}</h3>
      <div class="xrow wrap"><label class="xlab">${X('Longueur', 'Length')} <b id="gLv">16</b></label><input type="range" id="gL" min="10" max="32" value="16" style="flex:1"></div>
      <div class="xrow"><input class="xin" id="gO" readonly><button type="button" class="btn-line" id="gG">🎲</button><button type="button" class="btn-line" id="gC">📋</button></div>`);
    const analyse = (p) => {
      if (!p) return { score: 0, label: '', tips: [] };
      const low = p.toLowerCase(); let pool = 0;
      if (/[a-z]/.test(p)) pool += 26; if (/[A-Z]/.test(p)) pool += 26; if (/\d/.test(p)) pool += 10; if (/[^A-Za-z0-9]/.test(p)) pool += 32;
      let bits = p.length * Math.log2(pool || 1); const tips = [];
      if (COMMON.some((c) => low.includes(c))) { bits = Math.min(bits, 20); tips.push(X('Contient un mot très courant : les pirates l\'essaient en premier.', 'Contains a very common word: attackers try those first.')); }
      if (/(.)\1{2,}/.test(p)) { bits -= 8; tips.push(X('Évite les répétitions (aaa, 111).', 'Avoid repeats (aaa, 111).')); }
      if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|azer)/i.test(p)) { bits -= 10; tips.push(X('Évite les suites (1234, abcd, azer).', 'Avoid sequences (1234, abcd, qwer).')); }
      if (/^\d+$/.test(p)) tips.push(X('Que des chiffres : ajoute des lettres.', 'Digits only: add letters.'));
      if (/(19|20)\d\d/.test(p)) tips.push(X('Une année (naissance ?) se devine facilement.', 'A year (birth?) is easy to guess.'));
      if (p.length < 12) tips.push(X('Vise 12 caractères ou plus : une phrase de passe est idéale.', 'Aim for 12+ characters: a passphrase is ideal.'));
      if (pool < 62) tips.push(X('Mélange majuscules, minuscules, chiffres et symboles.', 'Mix upper/lower case, digits and symbols.'));
      bits = Math.max(0, bits);
      const sec = Math.pow(2, bits) / 1e10; // 10 milliards d'essais par seconde
      const fmt = (s) => s < 1 ? X('instantané', 'instant') : s < 60 ? Math.round(s) + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : s < 86400 ? Math.round(s / 3600) + ' h' : s < 31536000 ? Math.round(s / 86400) + X(' jours', ' days') : s < 3.15e9 ? Math.round(s / 31536000) + X(' ans', ' years') : X('des siècles', 'centuries');
      const score = bits < 28 ? 1 : bits < 40 ? 2 : bits < 60 ? 3 : 4;
      return { score, bits, time: fmt(sec), tips, label: [X('Très faible', 'Very weak'), X('Faible', 'Weak'), X('Moyen', 'Fair'), X('Solide', 'Strong'), X('Très solide', 'Very strong')][score] };
    };
    const colors = ['#e5534b', '#e5534b', '#ffb25e', '#7fffb0', '#7fffb0'];
    const draw = () => {
      const p = $('#pW', el).value, a = analyse(p), bar = $('#pB', el);
      bar.style.width = (p ? a.score * 25 : 0) + '%'; bar.style.background = colors[a.score];
      $('#pO', el).innerHTML = p ? `<div class="xkv"><span>${X('Niveau', 'Level')}</span><b>${a.label}</b></div><div class="xkv"><span>${X('Temps pour le casser (estimation)', 'Time to crack (estimate)')}</span><b>${a.time}</b></div>${a.tips.map((t) => `<p class="xtip">💡 ${esc(t)}</p>`).join('')}` : '';
    };
    const gen = () => {
      const n = +$('#gL', el).value, set = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?-_';
      const a = new Uint32Array(n); crypto.getRandomValues(a); let s = Array.from(a, (v) => set[v % set.length]).join('');
      if (!/\d/.test(s) || !/[^A-Za-z0-9]/.test(s)) s = s.slice(0, n - 2) + '7!';
      $('#gO', el).value = s; $('#gLv', el).textContent = n;
    };
    el.oninput = (e) => { if (e.target.id === 'pW') draw(); else if (e.target.id === 'gL') gen(); };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'pS') { const i = $('#pW', el); i.type = i.type === 'password' ? 'text' : 'password'; }
      else if (b.id === 'gG') gen();
      else if (b.id === 'gC') { const v = $('#gO', el).value; try { navigator.clipboard.writeText(v); JT.toast(X('Copié', 'Copied')); } catch { $('#gO', el).select(); } }
    };
    gen();
  };

  /* ======================= HUMAN ARENA ======================= */
  const best = () => jget('jt_arena', {});
  const setBest = (k, v) => { const b = best(); if (!(b[k] >= v)) { b[k] = v; jset('jt_arena', b); return true; } return false; };
  const GAMES = [
    ['bin', '🔢', 'Binaire express', 'Binary rush', 'Convertis 10 nombres. 60 secondes.', 'Convert 10 numbers. 60 seconds.'],
    ['ports', '🔌', 'Ports & protocoles', 'Ports & protocols', 'Associe chaque port à son service.', 'Match each port to its service.'],
    ['vf', '✅', 'Vrai ou faux tech', 'Tech true or false', '10 affirmations, une seule chance.', '10 statements, one shot each.'],
    ['ip', '🧮', 'Classe d\'adresse IP', 'IP class', 'Classe A, B ou C ? Public ou privé ?', 'Class A, B or C? Public or private?'],
  ];
  const PORTS = [[80, 'HTTP'], [443, 'HTTPS'], [22, 'SSH'], [21, 'FTP'], [25, 'SMTP'], [53, 'DNS'], [110, 'POP3'], [143, 'IMAP'], [3389, 'RDP'], [67, 'DHCP'], [23, 'Telnet'], [3306, 'MySQL']];
  const VF = [
    ['Un octet contient 8 bits.', 'A byte holds 8 bits.', true], ['La RAM garde les données quand on éteint le PC.', 'RAM keeps data when the PC is off.', false],
    ['HTTPS chiffre la connexion avec le site.', 'HTTPS encrypts the connection to the site.', true], ['Un SSD contient des disques qui tournent.', 'An SSD contains spinning disks.', false],
    ['192.168.1.1 est une adresse privée.', '192.168.1.1 is a private address.', true], ['Le DNS transforme un nom de site en adresse IP.', 'DNS turns a site name into an IP address.', true],
    ['Le mode navigation privée te rend invisible sur Internet.', 'Private browsing makes you invisible online.', false], ['Un pare-feu peut bloquer des connexions entrantes.', 'A firewall can block incoming connections.', true],
    ['Le Wi-Fi 2,4 GHz porte plus loin que le 5 GHz.', '2.4 GHz Wi-Fi reaches further than 5 GHz.', true], ['Linux est un système d\'exploitation.', 'Linux is an operating system.', true],
    ['Un virus ne peut pas passer par une clé USB.', 'A virus cannot spread through a USB stick.', false], ['1 Go vaut environ 1000 Mo.', '1 GB is about 1000 MB.', true],
    ['Python est un langage de programmation.', 'Python is a programming language.', true], ['Un mot de passe de 6 chiffres est très solide.', 'A 6-digit password is very strong.', false],
    ['Le port 22 sert normalement à SSH.', 'Port 22 is normally used for SSH.', true], ['Un fichier .exe est une image.', 'An .exe file is an image.', false],
    ['Un routeur relie ton réseau local à Internet.', 'A router links your local network to the Internet.', true], ['Les mises à jour corrigent aussi des failles de sécurité.', 'Updates also fix security holes.', true],
    ['Un « bit » peut valoir 0, 1 ou 2.', 'A "bit" can be 0, 1 or 2.', false], ['Le phishing est une technique de pêche en ligne légale.', 'Phishing is a legal online fishing technique.', false],
  ];
  MODS.arena = {
    title: () => 'Human Arena',
    render(el) {
      let play = false, gen = 0;
      const menu = () => {
        gen++; play = false; $('#xtitle').textContent = 'Human Arena'; const b = best(); el.onclick = gclick;
        tr(el, `<p class="xmuted">${X('Des mini-jeux d\'informatique. Une partie terminée te donne des XP (1 fois par jour et par jeu).', 'Computing mini-games. A finished game earns XP (once a day per game).')}</p>` +
          GAMES.map((g) => `<button type="button" class="xmenu" data-g="${g[0]}"><span>${g[1]}</span><b>${X(g[2], g[3])}<small>${X(g[4], g[5])}${b[g[0]] ? ' · ' + X('Record : ', 'Best: ') + b[g[0]] : ''}</small></b><i>›</i></button>`).join(''));
      };
      MODS.arena.back = () => { if (play) { clearInterval(timer); menu(); return true; } return false; };
      let timer = null;
      const end = (key, score, max, label, thr) => {
        clearInterval(timer); el.onclick = gclick; const rec = setBest(key, score); const xp = score >= thr ? award('arena-' + key, 8, label) : 0;
        tr(el, `<div class="xres"><span>${score >= thr ? '🏆' : '🙂'}</span><h3>${score}/${max}</h3><p>${rec ? X('Nouveau record ! ', 'New record! ') : ''}${xp ? '+' + xp + ' XP' : score >= thr ? '' : X('Il faut ' + thr + ' pour gagner des XP.', thr + ' needed to earn XP.')}</p></div><div class="xrow wrap"><button type="button" class="btn-main" data-g="${key}">${X('Rejouer', 'Play again')}</button><button type="button" class="btn-line" data-g="menu">${X('Menu', 'Menu')}</button></div>`);
      };
      const choice = (key, qs, thr, label) => {
        let i = 0, ok = 0; play = true; const my = ++gen, ep = EP.n;
        const show = () => {
          if (i >= qs.length) return end(key, ok, qs.length, label, thr);
          const q = qs[i];
          tr(el, `<div class="xk">${i + 1}/${qs.length} · ${ok} ✓</div><h3 class="xq">${esc(q.q)}</h3>${q.o.map((o, k) => `<button type="button" class="xopt" data-k="${k}">${esc(o)}</button>`).join('')}`);
          el.onclick = (e) => { const b = e.target.closest('.xopt'); if (!b || b.disabled) return; const k = +b.dataset.k; $$('.xopt', el).forEach((x) => { x.disabled = true; }); $$('.xopt', el)[q.a].classList.add('good'); if (k === q.a) ok++; else b.classList.add('bad'); setTimeout(() => { if (my !== gen || ep !== EP.n) return; i++; show(); }, 800); };
        };
        show();
      };
      const start = (k) => {
        el.onclick = gclick;
        if (k === 'bin') {
          let n = 0, ok = 0, left = 60; play = true; const my = ++gen, ep = EP.n;
          const next = () => {
            if (n >= 10) return end('bin', ok, 10, X('Binaire express', 'Binary rush'), 6);
            const dec = 1 + Math.floor(Math.random() * 255), toBin = Math.random() < 0.5;
            tr(el, `<div class="xk">${n + 1}/10 · ${ok} ✓ · <b id="bT">${left}</b>s</div><h3 class="xq">${toBin ? X('Écris ' + dec + ' en binaire', 'Write ' + dec + ' in binary') : X('Écris ' + dec.toString(2) + ' en décimal', 'Write ' + dec.toString(2) + ' in decimal')}</h3>
              <form id="bF" class="xrow"><input class="xin" id="bI" inputmode="numeric" autocomplete="off" autofocus><button class="btn-main" type="submit">OK</button></form>`);
            $('#bI', el).focus();
            $('#bF', el).onsubmit = (e) => { e.preventDefault(); const v = $('#bI', el).value.trim(); if ((toBin ? v.replace(/^0+(?=.)/, '') === dec.toString(2) : v === String(dec))) ok++; n++; next(); };
          };
          clearInterval(timer); timer = setInterval(() => { if (my !== gen || ep !== EP.n) { clearInterval(timer); return; } left--; const t = $('#bT', el); if (t) t.textContent = left; if (left <= 0) end('bin', ok, 10, X('Binaire express', 'Binary rush'), 6); }, 1000);
          next();
        } else if (k === 'ports') {
          const qs = shuffle(PORTS).slice(0, 8).map(([p, s]) => { const o = shuffle([s, ...shuffle(PORTS.filter((x) => x[1] !== s)).slice(0, 3).map((x) => x[1])]); return { q: X('Quel service utilise le port ' + p + ' ?', 'Which service uses port ' + p + '?'), o, a: o.indexOf(s) }; });
          choice('ports', qs, 6, X('Ports & protocoles', 'Ports & protocols'));
        } else if (k === 'vf') {
          const qs = shuffle(VF).slice(0, 10).map((v) => ({ q: X(v[0], v[1]), o: [X('Vrai', 'True'), X('Faux', 'False')], a: v[2] ? 0 : 1 }));
          choice('vf', qs, 7, X('Vrai ou faux tech', 'Tech true or false'));
        } else if (k === 'ip') {
          const qs = Array.from({ length: 8 }, () => {
            const pick = Math.floor(Math.random() * 6); let ip, ans;
            if (pick === 0) { ip = `10.${r(255)}.${r(255)}.${r(254) + 1}`; ans = X('Privée (classe A)', 'Private (class A)'); }
            else if (pick === 1) { ip = `172.${16 + r(16)}.${r(255)}.${r(254) + 1}`; ans = X('Privée (classe B)', 'Private (class B)'); }
            else if (pick === 2) { ip = `192.168.${r(255)}.${r(254) + 1}`; ans = X('Privée (classe C)', 'Private (class C)'); }
            else if (pick === 3) { ip = `8.8.${r(255)}.${r(254) + 1}`; ans = X('Publique (classe A)', 'Public (class A)'); }
            else if (pick === 4) { ip = `${130 + r(40)}.${r(255)}.${r(255)}.${r(254) + 1}`; ans = X('Publique (classe B)', 'Public (class B)'); if (/^172\./.test(ip)) { ip = '150.12.4.9'; } }
            else { ip = `${194 + r(28)}.${r(255)}.${r(255)}.${r(254) + 1}`; ans = X('Publique (classe C)', 'Public (class C)'); }
            const all = [X('Privée (classe A)', 'Private (class A)'), X('Privée (classe B)', 'Private (class B)'), X('Privée (classe C)', 'Private (class C)'), X('Publique (classe A)', 'Public (class A)'), X('Publique (classe B)', 'Public (class B)'), X('Publique (classe C)', 'Public (class C)')];
            const o = shuffle([ans, ...shuffle(all.filter((x) => x !== ans)).slice(0, 3)]);
            return { q: X('Adresse ' + ip + ' ?', 'Address ' + ip + '?'), o, a: o.indexOf(ans) };
          });
          choice('ip', qs, 6, X('Classe d\'adresse IP', 'IP class'));
        }
      };
      const r = (n) => Math.floor(Math.random() * n);
      const gclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === 'menu') { menu(); return; } start(b.dataset.g); };
      el.onclick = gclick; menu();
    },
  };
})();
