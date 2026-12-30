/* JikelTech — « Plus » : mot du jour, Le saviez-vous, Mon actualité, quiz actu, lecture hors connexion, Wrapped.
   Les gros modules (outils, jeux, examens, IA, communauté…) se chargent seulement quand on les ouvre. */
(() => {
  'use strict';
  const JT = window.JT;
  if (!JT) return;
  const { $, $$, esc, store, jget, jset, dayKey, getProg, saveProg, logHist, toast, getProfile } = JT;
  const EN = window.I18N && I18N.lang === 'en';
  const X = (fr, en) => (EN ? en : fr);
  const APP = () => window.LUMEN_APP || null;
  const dayNum = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
  const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const shuffle = (a, rnd = Math.random) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const normTxt = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------- Contenus du jour ---------- */
  const WORDS = [
    ['Bande passante', 'Bandwidth', 'La quantité de données qu\'une connexion peut faire passer en une seconde.', 'The amount of data a connection can carry per second.'],
    ['Latence', 'Latency', 'Le temps que met un message pour aller et revenir (le « ping »).', 'The time a message takes to go and come back (the "ping").'],
    ['Pare-feu', 'Firewall', 'Un filtre qui bloque les connexions dangereuses vers ton appareil.', 'A filter that blocks dangerous connections to your device.'],
    ['Phishing', 'Phishing', 'Un faux message qui imite une banque ou un service pour voler tes mots de passe.', 'A fake message imitating a bank or service to steal your passwords.'],
    ['Cache', 'Cache', 'Une copie gardée près de toi pour que ça aille plus vite la prochaine fois.', 'A copy kept nearby so things load faster next time.'],
    ['Cloud', 'Cloud', 'Des ordinateurs d\'une entreprise, sur Internet, qui gardent tes fichiers ou font tourner tes applis.', 'Computers run by a company on the Internet that store your files or run your apps.'],
    ['Pixel', 'Pixel', 'Le plus petit point d\'une image ou d\'un écran.', 'The smallest dot of an image or screen.'],
    ['Algorithme', 'Algorithm', 'Une suite d\'étapes précises pour résoudre un problème.', 'A precise series of steps to solve a problem.'],
    ['Adresse IP', 'IP address', 'Le numéro qui identifie un appareil sur un réseau.', 'The number that identifies a device on a network.'],
    ['DNS', 'DNS', 'L\'annuaire d\'Internet : il transforme « jikeltech.netlify.app » en adresse IP.', 'The phonebook of the Internet: it turns "jikeltech.netlify.app" into an IP address.'],
    ['Ransomware', 'Ransomware', 'Un virus qui bloque tes fichiers et réclame de l\'argent pour les rendre.', 'Malware that locks your files and demands money to give them back.'],
    ['Authentification à deux facteurs', 'Two-factor authentication', 'Un deuxième code (SMS ou appli) demandé en plus du mot de passe.', 'A second code (SMS or app) asked on top of your password.'],
    ['Open source', 'Open source', 'Un logiciel dont le code est public : tout le monde peut le lire et l\'améliorer.', 'Software whose code is public: anyone can read and improve it.'],
    ['Bug', 'Bug', 'Une erreur dans un programme qui le fait mal fonctionner.', 'A mistake in a program that makes it misbehave.'],
    ['Firmware', 'Firmware', 'Le petit logiciel intégré dans un appareil (box, imprimante, SSD).', 'The small software built into a device (router, printer, SSD).'],
    ['Pilote', 'Driver', 'Le programme qui permet à Windows de parler à un matériel (imprimante, carte son).', 'The program that lets Windows talk to hardware (printer, sound card).'],
    ['SSD', 'SSD', 'Un disque sans pièce mobile, bien plus rapide qu\'un disque dur classique.', 'A drive with no moving parts, much faster than a classic hard disk.'],
    ['RAM', 'RAM', 'La mémoire de travail : elle se vide quand on éteint l\'ordinateur.', 'The working memory: it empties when you turn the computer off.'],
    ['VPN', 'VPN', 'Un tunnel chiffré qui cache ton trafic aux curieux du réseau.', 'An encrypted tunnel that hides your traffic from network snoopers.'],
    ['Chiffrement', 'Encryption', 'Rendre des données illisibles sans la bonne clé.', 'Making data unreadable without the right key.'],
    ['API', 'API', 'Une porte qui permet à deux programmes de s\'échanger des données.', 'A door that lets two programs exchange data.'],
    ['Sauvegarde', 'Backup', 'Une copie de tes données, gardée ailleurs, pour le jour où tout disparaît.', 'A copy of your data kept elsewhere for the day everything disappears.'],
    ['Wi-Fi', 'Wi-Fi', 'La connexion sans fil locale, par ondes radio, vers ta box.', 'The local wireless connection, by radio, to your router.'],
    ['Routeur', 'Router', 'L\'appareil qui relie ton réseau local à Internet.', 'The device that connects your local network to the Internet.'],
    ['Pâte thermique', 'Thermal paste', 'La pâte entre le processeur et son ventirad qui aide à évacuer la chaleur.', 'The paste between the processor and its cooler that helps move heat away.'],
    ['Cookie', 'Cookie', 'Un petit fichier qu\'un site garde chez toi pour te reconnaître.', 'A small file a site keeps on your device to recognise you.'],
    ['Machine virtuelle', 'Virtual machine', 'Un ordinateur simulé à l\'intérieur d\'un autre.', 'A simulated computer running inside another one.'],
    ['Intelligence artificielle', 'Artificial intelligence', 'Des programmes qui apprennent sur des exemples pour accomplir des tâches « intelligentes ».', 'Programs that learn from examples to carry out "smart" tasks.'],
    ['Domaine', 'Domain name', 'Le nom lisible d\'un site, comme jikeltech.netlify.app.', 'A site\'s readable name, like jikeltech.netlify.app.'],
    ['Débit', 'Throughput', 'La vitesse réelle de transfert, en Mb/s ou Mo/s.', 'The real transfer speed, in Mb/s or MB/s.'],
  ];
  const FACTS = [
    ['Le premier « bug » informatique était un vrai papillon de nuit coincé dans un ordinateur, en 1947.', 'The first computer "bug" was a real moth stuck in a computer in 1947.'],
    ['Un octet contient 8 bits, et un bit ne vaut que 0 ou 1.', 'A byte holds 8 bits, and a bit is only ever 0 or 1.'],
    ['Plus de 95 % des mots de passe volés sont des mots trop simples ou réutilisés.', 'Most stolen passwords are simple or reused ones.'],
    ['Le premier site web de l\'histoire est toujours en ligne : info.cern.ch.', 'The very first website is still online: info.cern.ch.'],
    ['Un câble réseau RJ45 de catégorie 6 peut transporter jusqu\'à 10 Gb/s sur de courtes distances.', 'A Cat 6 RJ45 cable can carry up to 10 Gb/s over short distances.'],
    ['Un ordinateur qui chauffe beaucoup a souvent juste besoin d\'un bon dépoussiérage.', 'A computer running hot often just needs a good dusting.'],
    ['Le Wi-Fi 5 GHz va plus vite mais porte moins loin que le 2,4 GHz.', '5 GHz Wi-Fi is faster but reaches less far than 2.4 GHz.'],
    ['Python porte le nom d\'un groupe d\'humoristes (les Monty Python), pas d\'un serpent.', 'Python is named after a comedy group (Monty Python), not the snake.'],
    ['L\'adresse 127.0.0.1 désigne « cet ordinateur-ci » : c\'est l\'adresse de bouclage.', 'The address 127.0.0.1 means "this very computer": the loopback address.'],
    ['Le premier SMS de l\'histoire disait « Merry Christmas » (1992).', 'The first SMS ever said "Merry Christmas" (1992).'],
    ['Une batterie de téléphone dure plus longtemps entre 20 % et 80 % de charge.', 'A phone battery lasts longer when kept between 20% and 80%.'],
    ['Un mot de passe de 16 caractères est exponentiellement plus dur à casser qu\'un de 8.', 'A 16-character password is exponentially harder to crack than an 8-character one.'],
    ['Les câbles sous-marins transportent environ 95 % du trafic Internet entre continents.', 'Undersea cables carry about 95% of intercontinental Internet traffic.'],
    ['Le Cameroun est relié au monde par plusieurs câbles sous-marins qui arrivent à Kribi et Douala.', 'Cameroon is linked to the world by undersea cables landing at Kribi and Douala.'],
    ['Le mot « pixel » vient de « picture element », élément d\'image.', 'The word "pixel" comes from "picture element".'],
    ['Éteindre et rallumer un appareil règle une grande partie des pannes bizarres.', 'Turning a device off and on again fixes a big share of strange faults.'],
    ['Le HTML n\'est pas un langage de programmation mais un langage de description de page.', 'HTML is not a programming language but a page-description language.'],
    ['Une clé USB peut contenir un virus : ne branche pas une clé trouvée par terre.', 'A USB stick can carry malware: never plug in one you found on the ground.'],
    ['Le premier disque dur (1956) pesait plus d\'une tonne pour 5 Mo.', 'The first hard drive (1956) weighed over a tonne for 5 MB.'],
    ['Les écrans OLED éteignent complètement les pixels noirs : d\'où le noir parfait.', 'OLED screens switch black pixels fully off: hence the perfect black.'],
    ['Un « like » sur un faux lien peut suffire à diffuser une arnaque à tes amis.', 'One "like" on a fake link can be enough to spread a scam to your friends.'],
    ['Chaque ordinateur a une adresse MAC unique gravée dans sa carte réseau.', 'Every computer has a unique MAC address built into its network card.'],
    ['Le code QR a été inventé au Japon en 1994 pour suivre des pièces de voiture.', 'The QR code was invented in Japan in 1994 to track car parts.'],
    ['Mettre à jour son téléphone corrige souvent des failles de sécurité, pas seulement des bugs.', 'Updating your phone often fixes security holes, not just bugs.'],
    ['Linux fait tourner la grande majorité des serveurs et tous les téléphones Android (via son noyau).', 'Linux runs most servers and every Android phone (through its kernel).'],
    ['Les ordinateurs comptent en binaire : 5 s\'écrit 101.', 'Computers count in binary: 5 is written 101.'],
    ['Une sauvegarde qui n\'est que sur le même disque n\'est pas une vraie sauvegarde.', 'A backup kept on the same disk is not a real backup.'],
    ['Le « cloud » n\'est pas dans le ciel : ce sont des salles remplies de serveurs.', 'The "cloud" is not in the sky: it\'s rooms full of servers.'],
    ['En 2026, plus de la moitié des Camerounais connectés naviguent surtout depuis un téléphone.', 'Most connected Cameroonians browse mainly from a phone.'],
    ['Le premier iPhone date de 2007, Android de 2008.', 'The first iPhone dates from 2007, Android from 2008.'],
  ];
  const todayWord = () => WORDS[dayNum() % WORDS.length];
  const todayFact = () => FACTS[(dayNum() * 7 + 3) % FACTS.length];

  /* ---------- Fenêtre plein écran ---------- */
  const MODS = {};
  const FILES = { tools: 'xtools.js', learn: 'xlearn.js', ai: 'xai.js', comm: 'xcomm.js' };
  const loaded = {};
  function loadFile(k) {
    if (loaded[k]) return loaded[k];
    loaded[k] = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'assets/' + FILES[k] + '?v=34'; s.onload = () => ok(); s.onerror = () => { delete loaded[k]; ko(new Error('load')); };
      document.head.appendChild(s);
    });
    return loaded[k];
  }
  const ov = document.createElement('div');
  ov.id = 'xov'; ov.className = 'xov'; ov.hidden = true;
  ov.innerHTML = '<div class="xhead"><button type="button" class="xback" data-x="back" aria-label="Retour">←</button><b id="xtitle"></b></div><div class="xbody" id="xbody"></div>';
  document.body.appendChild(ov);
  let isOpen = false, cur = null;
  const EP = { n: 0 };
  const body = () => $('#xbody');
  function closeOv(fromPop) {
    if (!isOpen) return;
    EP.n++; isOpen = false; ov.hidden = true; document.body.classList.remove('xopen'); cur = null;
    document.dispatchEvent(new CustomEvent('jt:xclose'));
    if (!fromPop) { skipPop = true; try { history.back(); } catch { skipPop = false; } }
  }
  let skipPop = false;
  addEventListener('popstate', () => { if (skipPop) { skipPop = false; return; } if (isOpen) closeOv(true); });
  async function open(name, arg) {
    EP.n++;
    const first = !isOpen;
    const group = (MODS[name] && MODS[name].group) || name;
    isOpen = true; ov.hidden = false; document.body.classList.add('xopen');
    if (first) { try { history.pushState({ jtx: 1 }, '', location.href); } catch { /* ignore */ } }
    cur = name;
    $('#xtitle').textContent = '…';
    body().innerHTML = '<p class="xmuted">' + X('Chargement…', 'Loading…') + '</p>';
    ov.scrollTop = 0;
    const map = { ai: 'ai', tools: 'tools', arena: 'tools', exam: 'learn', certs: 'learn', sosdiag: 'learn', comm: 'comm' };
    try { if (!MODS[name] && map[name]) await loadFile(map[name]); } catch { body().innerHTML = '<p class="xerr">' + X('Connexion impossible. Réessaie.', 'Could not load. Try again.') + '</p>'; return; }
    const m = MODS[name];
    if (!m) { body().innerHTML = '<p class="xerr">' + X('Section introuvable.', 'Section not found.') + '</p>'; return; }
    $('#xtitle').textContent = m.title();
    body().innerHTML = '';
    m.render(body(), arg);
    ov.scrollTop = 0;
    JT.track && JT.track('x_open', { m: name, g: group });
  }
  // Retour interne : un module peut gérer son propre « retour » (hook), sinon on ferme.
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-x="back"]');
    if (!b) return;
    if (cur && MODS[cur] && MODS[cur].back && MODS[cur].back()) return;
    closeOv(false);
  });
  const award = (key, xp, label) => { // XP une seule fois par jour et par clé
    const g = getProg();
    const done = jget('jt_xday', {});
    if (done[key] === dayKey()) return 0;
    done[key] = dayKey(); jset('jt_xday', done);
    g.xp += xp; JT.touchStreak(g); logHist(g, 'extra', label, xp, true, '');
    saveProg(g);
    toast('+' + xp + ' XP');
    return xp;
  };
  window.JTX = { EP, X, EN, MODS, open, close: () => closeOv(false), body, seeded, shuffle, dayNum, normTxt, award, loadFile, WORDS, FACTS, todayWord, todayFact };

  /* ---------- Accueil : cartes « Plus » ---------- */
  const ICONS = {"ai": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><rect x=\"9\" y=\"9\" width=\"6\" height=\"6\"/><path d=\"M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3\"/>", "tools": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>", "arena": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>", "exam": "<path d=\"M9 11l3 3L22 4\"/><path d=\"M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11\"/>", "certs": "<circle cx=\"12\" cy=\"8\" r=\"7\"/><path d=\"M8.21 13.89L7 23l5-3 5 3-1.21-9.12\"/>", "comm": "<path d=\"M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z\"/>", "myfeed": "<path d=\"M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16\"/><circle cx=\"5\" cy=\"19\" r=\"1\"/>", "wrapped": "<path d=\"M18 20V10M12 20V4M6 20v-6\"/>"};
  const TILES = [
    ['ai', '🤖', 'Jikel AI', 'Jikel AI'], ['tools', '🧰', 'Outils', 'Tools'], ['arena', '🎮', 'Human Arena', 'Human Arena'],
    ['exam', '📝', 'Examens blancs', 'Mock exams'], ['certs', '🏅', 'Certificats', 'Certificates'], ['comm', '💬', 'Communauté', 'Community'],
    ['myfeed', '📰', 'Mon actualité', 'My news'], ['wrapped', '📈', 'JikelTech Wrapped', 'JikelTech Wrapped'],
  ];
  /* Accueil : Mot du jour et Le saviez-vous, l'un après l'autre (30 s) */
  let dailyTimer = 0;
  function dailyPanels() {
    const w = todayWord(), f = todayFact();
    return [
      `<div class="xk">${X('Mot du jour', 'Word of the day')}</div><h3>${esc(X(w[0], w[1]))}</h3><p>${esc(X(w[2], w[3]))}</p>`,
      `<div class="xk">${X('Le saviez-vous ?', 'Did you know?')}</div><p class="xfact">${esc(X(f[0], f[1]))}</p>`,
    ];
  }
  function paintHome() {
    const h = $('#homeDaily');
    clearInterval(dailyTimer);
    if (!h) return;
    const P = dailyPanels();
    let i = 0;
    h.innerHTML = '<div class="xdaily" id="xdailyBox"></div><div class="xdots"><i class="on"></i><i></i></div>';
    const box = h.querySelector('#xdailyBox'), dots = h.querySelectorAll('.xdots i');
    const show = () => { box.innerHTML = P[i]; dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
    show();
    dailyTimer = setInterval(() => {
      if (!box.isConnected) { clearInterval(dailyTimer); return; }
      if (document.hidden) return;
      box.classList.add('out');
      setTimeout(() => { i = (i + 1) % P.length; show(); box.classList.remove('out'); }, 350);
    }, 30000);
  }
  MODS.options = {
    title: () => X('Options', 'Options'),
    render(el) {
      el.innerHTML = `<div class="xlinks opt-list">${TILES.map((t) => `<button type="button" class="xlink" data-xo="${t[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t[0]] || ''}</svg><span>${X(t[2], t[3])}</span></button>`).join('')}</div>`;
    },
  };
  window.JTX.home = paintHome;
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-xo]');
    if (!t) return;
    const k = t.dataset.xo;
    if (k === 'ai' || k === 'tools' || k === 'arena' || k === 'exam' || k === 'certs' || k === 'comm' || k === 'sosdiag') open(k, t.dataset.arg);
    else if (k === 'options') open(k);
    else if (k === 'myfeed' || k === 'wrapped' || k === 'quiz' || k === 'offline') open(k);
  });

  /* ---------- Mon actualité / quiz actu / hors connexion ---------- */
  const kw = (a) => normTxt([a.title, a.summary, (a.keywords || []).join(' ')].join(' '));
  function interests() { return jget('jt_interests', { cats: [], words: [] }); }
  function feedList() {
    const app = APP(); if (!app) return [];
    const it = interests();
    const favs = (() => { try { return JSON.parse(localStorage.getItem('lumen_favs') || '[]'); } catch { return []; } })();
    const favWords = {};
    favs.forEach((a) => (a.keywords || []).forEach((k) => { favWords[normTxt(k)] = (favWords[normTxt(k)] || 0) + 1; }));
    const words = it.words.map(normTxt).filter(Boolean);
    const all = [...app.articles, ...app.wanda];
    return all.map((a) => {
      let sc = 0; const t = kw(a);
      if (it.cats.includes(a.category)) sc += 3;
      words.forEach((w) => { if (t.includes(w)) sc += 4; });
      (a.keywords || []).forEach((k) => { sc += Math.min(2, favWords[normTxt(k)] || 0); });
      return { a, sc: sc + app.score(a) * 0.05 };
    }).filter((x) => x.sc > 0.5 || !(it.cats.length || it.words.length)).sort((x, y) => y.sc - x.sc).slice(0, 20).map((x) => x.a);
  }
  const artRow = (a) => `<button type="button" class="xart" data-art="${esc(a.id)}"><small>${esc(APP().catLabel(a.category))} · ${esc(a.source || '')}</small><b>${esc(a.title)}</b></button>`;
  MODS.myfeed = {
    title: () => X('Mon actualité', 'My news'),
    render(el) {
      const app = APP(), it = interests();
      const cats = Object.entries(app ? app.cats : {});
      const list = feedList();
      el.innerHTML = `<p class="xmuted">${X('Choisis tes sujets : ton fil se classe tout seul. Les articles que tu mets en favoris l\'affinent aussi.', 'Pick your topics: your feed ranks itself. Articles you favourite also refine it.')}</p>
        <div class="xchips">${cats.map(([k, v]) => `<button type="button" class="xchip${it.cats.includes(k) ? ' on' : ''}" data-cat="${esc(k)}">${esc(v)}</button>`).join('')}</div>
        <form class="xrow" id="xwForm"><input class="xin" id="xw" maxlength="30" placeholder="${X('Ajouter un mot-clé (ex : Huawei, Linux)', 'Add a keyword (e.g. Huawei, Linux)')}"><button class="btn-line" type="submit">+</button></form>
        <div class="xchips">${it.words.map((w, i) => `<button type="button" class="xchip on" data-rw="${i}">${esc(w)} ✕</button>`).join('')}</div>
        <div class="xrow wrap"><button type="button" class="btn-line" data-xo="quiz">🧠 ${X('Quiz actu du jour', 'News quiz of the day')}</button><button type="button" class="btn-line" data-xo="offline">📥 ${X('Lire hors connexion', 'Read offline')}</button></div>
        <h3 class="xh">${X('Pour toi', 'For you')}</h3>${list.length ? list.map(artRow).join('') : `<p class="xmuted">${X('Aucun article pour le moment.', 'No articles yet.')}</p>`}`;
      el.onclick = (e) => {
        const c = e.target.closest('[data-cat]'), r = e.target.closest('[data-rw]'), a = e.target.closest('[data-art]');
        if (c) { const x = interests(); x.cats = x.cats.includes(c.dataset.cat) ? x.cats.filter((k) => k !== c.dataset.cat) : [...x.cats, c.dataset.cat]; jset('jt_interests', x); MODS.myfeed.render(el); }
        else if (r) { const x = interests(); x.words.splice(+r.dataset.rw, 1); jset('jt_interests', x); MODS.myfeed.render(el); }
        else if (a) { closeOv(true); location.hash = '#a=' + encodeURIComponent(a.dataset.art); }
      };
      $('#xw', el).closest('form').onsubmit = (e) => {
        e.preventDefault(); const v = $('#xw', el).value.trim(); if (!v) return;
        const x = interests(); if (!x.words.includes(v) && x.words.length < 12) x.words.push(v); jset('jt_interests', x); MODS.myfeed.render(el);
      };
    },
  };
  MODS.quiz = {
    group: 'myfeed',
    title: () => X('Quiz actu du jour', 'News quiz of the day'),
    back: () => { open('myfeed'); return true; },
    render(el) {
      const app = APP();
      const pool = app ? app.articles.filter((a) => a.source && a.title).slice(0, 40) : [];
      const sources = [...new Set(pool.map((a) => a.source))];
      if (pool.length < 6 || sources.length < 4) { el.innerHTML = `<p class="xmuted">${X('Pas assez d\'actus pour un quiz maintenant. Reviens plus tard.', 'Not enough news for a quiz right now. Come back later.')}</p>`; return; }
      const rnd = seeded(dayNum() * 31 + 7);
      const picks = shuffle(pool, rnd).slice(0, 5);
      const cats = Object.entries(app.cats);
      const qs = picks.map((a, i) => {
        if (i % 2 === 0) { const opts = shuffle([a.source, ...shuffle(sources.filter((s) => s !== a.source), rnd).slice(0, 3)], rnd); return { q: X('Quelle source a publié : « ' + a.title + ' » ?', 'Which source published: "' + a.title + '"?'), o: opts, a: opts.indexOf(a.source) }; }
        const label = app.catLabel(a.category); const opts = shuffle([label, ...shuffle(cats.map((c) => c[1]).filter((c) => c !== label), rnd).slice(0, 3)], rnd);
        return { q: X('Dans quelle rubrique est classé : « ' + a.title + ' » ?', 'Which section is this in: "' + a.title + '"?'), o: opts, a: opts.indexOf(label) };
      });
      let i = 0, ok = 0;
      const show = () => {
        if (i >= qs.length) {
          const xp = ok >= 4 ? award('quiz', 10, X('Quiz actu', 'News quiz')) : 0;
          el.innerHTML = `<div class="xres"><span>${ok >= 4 ? '🏆' : '🙂'}</span><h3>${ok}/${qs.length}</h3><p>${ok >= 4 ? X('Bravo, tu suis l\'actu !', 'Well done, you keep up with the news!') : X('Pas mal. Lis les actus et reviens demain.', 'Not bad. Read the news and come back tomorrow.')}${xp ? ' +' + xp + ' XP' : ''}</p></div>`;
          return;
        }
        const q = qs[i];
        el.innerHTML = `<div class="xk">${i + 1}/${qs.length}</div><h3 class="xq">${esc(q.q)}</h3>${q.o.map((o, k) => `<button type="button" class="xopt" data-k="${k}">${esc(o)}</button>`).join('')}`;
        el.onclick = (e) => {
          const b = e.target.closest('.xopt'); if (!b || b.disabled) return;
          const k = +b.dataset.k; $$('.xopt', el).forEach((x) => { x.disabled = true; });
          $$('.xopt', el)[q.a].classList.add('good'); if (k !== q.a) b.classList.add('bad'); else ok++;
          const ep = EP.n; setTimeout(() => { if (ep !== EP.n) return; i++; show(); }, 900);
        };
      };
      show();
    },
  };
  MODS.offline = {
    group: 'myfeed',
    title: () => X('Lecture hors connexion', 'Offline reading'),
    back: () => { open('myfeed'); return true; },
    render(el) {
      const app = APP();
      const saved = jget('jt_offline', { at: '', items: [] });
      const favs = (() => { try { return JSON.parse(localStorage.getItem('lumen_favs') || '[]'); } catch { return []; } })();
      const items = [...favs, ...saved.items.filter((s) => !favs.some((f) => f.id === s.id))];
      el.innerHTML = `<p class="xmuted">${X('Garde les résumés des actus sur ton téléphone pour les lire sans Internet. Les articles complets restent chez leur éditeur et demandent une connexion.', 'Keep news summaries on your phone to read without Internet. Full articles stay at the publisher and need a connection.')}</p>
        <button type="button" class="btn-main" id="xdl">📥 ${X('Télécharger les 30 dernières actus', 'Download the latest 30 stories')}</button>
        <p class="xmuted" id="xdlmsg">${saved.at ? X('Dernier téléchargement : ', 'Last download: ') + esc(saved.at) : ''}</p>
        <h3 class="xh">${X('Disponible hors connexion', 'Available offline')} (${items.length})</h3>
        <div id="xofl">${items.map((a) => `<details class="xdet"><summary>${esc(a.title)}</summary><p>${esc(a.summary || '')}</p><small>${esc(a.source || '')}</small> · <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${X('Ouvrir l\'article', 'Open article')}</a></details>`).join('') || `<p class="xmuted">${X('Rien pour le moment.', 'Nothing yet.')}</p>`}</div>`;
      $('#xdl', el).onclick = () => {
        const list = app ? [...app.articles, ...app.wanda].slice(0, 30).map((a) => ({ id: a.id, title: a.title, summary: a.summary, source: a.source, url: a.url, category: a.category })) : [];
        if (!list.length) { $('#xdlmsg', el).textContent = X('Aucune actu chargée.', 'No news loaded.'); return; }
        jset('jt_offline', { at: new Date().toLocaleString(EN ? 'en-GB' : 'fr-FR'), items: list });
        MODS.offline.render(el); toast(X('Actus enregistrées', 'Stories saved'));
      };
    },
  };

  /* ---------- JikelTech Wrapped (bilan du mois) ---------- */
  function wrappedData() {
    const g = getProg(), ym = dayKey().slice(0, 7);
    const hist = g.history.filter((h) => (h.d || '').startsWith(ym));
    const xp = hist.reduce((s, h) => s + (h.xp || 0), 0);
    const chapters = hist.filter((h) => h.k === 'chap' || h.k === 'exam').length;
    const daysActive = new Set(hist.map((h) => h.d)).size;
    const mods = JT.coursesProgress ? JT.coursesProgress() : [];
    const top = mods.slice().sort((a, b) => b.done - a.done)[0];
    const lg = JT.rank ? JT.rank.leagueOf(g.xp) : null;
    return { g, hist, xp, chapters, daysActive, top: top && top.done ? top : null, lg, ym };
  }
  MODS.wrapped = {
    title: () => 'JikelTech Wrapped',
    render(el) {
      const d = wrappedData(), p = getProfile();
      const month = new Date().toLocaleDateString(EN ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' });
      const cards = [
        ['✨', X('Ton mois sur JikelTech', 'Your month on JikelTech'), (p.name ? p.name + ' · ' : '') + month],
        ['⚡', d.xp + ' XP', X('gagnés ce mois-ci (sur tes 40 dernières activités)', 'earned this month (from your last 40 activities)')],
        ['📚', String(d.hist.length), X('activités : chapitres, défis, jeux, examens', 'activities: chapters, challenges, games, exams')],
        ['🔥', d.g.streak.best + (EN ? ' days' : ' jours'), X('ta meilleure série · ' + d.daysActive + ' jours actifs ce mois', 'your best streak · ' + d.daysActive + ' active days this month')],
        [d.top ? '🏆' : '🌱', d.top ? d.top.emoji + ' ' + d.top.name : X('Ton premier cours t\'attend', 'Your first course awaits'), d.top ? X(d.top.done + ' chapitres validés · ton module n°1', d.top.done + ' chapters done · your #1 module') : X('Commence un module pour apparaître ici', 'Start a module to show up here')],
        [d.lg ? d.lg.cur.e : '🥉', d.lg ? X('Ligue ' + d.lg.cur.n, d.lg.cur.n + ' league') : '', d.g.xp + ' XP ' + X('au total', 'in total') + ' · ' + d.g.badges.length + ' badges'],
      ];
      el.innerHTML = `<div class="xwrap" id="xwr">${cards.map((c, i) => `<div class="xwc c${i % 4}"><span class="e">${c[0]}</span><h2>${esc(c[1])}</h2><p>${esc(c[2])}</p></div>`).join('')}</div>
        <p class="xmuted center">${X('Fais défiler →', 'Swipe →')}</p>
        <div class="xrow wrap"><button type="button" class="btn-main" id="xwdl">⬇️ ${X('Télécharger l\'image', 'Download image')}</button></div>`;
      $('#xwdl', el).onclick = () => {
        const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, 1080, 1350); gr.addColorStop(0, '#0B0F0D'); gr.addColorStop(1, '#16382a'); x.fillStyle = gr; x.fillRect(0, 0, 1080, 1350);
        x.fillStyle = '#7FFFB0'; x.font = '700 54px sans-serif'; x.fillText('JikelTech Wrapped', 70, 120);
        x.fillStyle = '#ECE9DF'; x.font = '400 38px sans-serif'; x.fillText((p.name ? p.name + ' · ' : '') + month, 70, 180);
        const rows = [['⚡ XP', d.xp], [X('📚 Activités', '📚 Activities'), d.hist.length], [X('🔥 Meilleure série', '🔥 Best streak'), d.g.streak.best], [X('🏅 Badges', '🏅 Badges'), d.g.badges.length], [X('⭐ XP total', '⭐ Total XP'), d.g.xp]];
        rows.forEach((r, i) => { x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(70, 260 + i * 160, 940, 130); x.fillStyle = '#ECE9DF'; x.font = '400 44px sans-serif'; x.fillText(r[0], 110, 340 + i * 160); x.fillStyle = '#7FFFB0'; x.font = '700 70px sans-serif'; x.textAlign = 'right'; x.fillText(String(r[1]), 970, 345 + i * 160); x.textAlign = 'left'; });
        x.fillStyle = '#B9B6AC'; x.font = '400 34px sans-serif'; x.fillText('jikeltech.netlify.app', 70, 1290);
        const a = document.createElement('a'); a.download = 'jikeltech-wrapped.png'; a.href = c.toDataURL('image/png'); a.click();
      };
    },
  };

  /* ---------- Raccourcis dans SOS Tech et Apprendre ---------- */
  /* Assistant flottant « Toc à un technicien » (onglet SOS Tech) */
  const fab = document.createElement('button');
  fab.type = 'button'; fab.id = 'xtech'; fab.className = 'xtech'; fab.dataset.xo = 'ai'; fab.hidden = true;
  fab.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></svg><span>${X('Ndem Assist', 'Ndem Assist')}</span>`;
  document.body.appendChild(fab);
  const paintFab = () => { fab.hidden = !document.body.classList.contains('tab-sos'); };
  new MutationObserver(paintFab).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  paintFab();

  /* ---------- Démarrage ---------- */
  document.addEventListener('jt:tab', (e) => { if (e.detail === 'home') paintHome(); });
  paintHome();
})();
