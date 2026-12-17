/* JikelTech — Communauté : forum, questions-réponses, partage de projets, profils publics et entraide (Supabase, avec l'identité du classement). */
(() => {
  'use strict';
  const JT = window.JT, JX = window.JTX;
  if (!JT || !JX) return;
  const { $, $$, esc, jget, getProfile, setProfile, toast } = JT;
  const { X, EN, MODS } = JX;
  const cfg = () => window.LUMEN || {};
  const online = () => !!(cfg().RANK_URL && cfg().RANK_KEY);
  const me = () => jget('jt_rank', {});
  const hdr = () => { const k = cfg().RANK_KEY, h = { apikey: k, 'Content-Type': 'application/json' }; if (/^eyJ/.test(k)) h.Authorization = 'Bearer ' + k; return h; };
  const get = async (path) => { const r = await fetch(cfg().RANK_URL + '/rest/v1/' + path, { headers: hdr() }); if (!r.ok) throw new Error('get'); return r.json(); };
  const rpc = async (name, body) => {
    const r = await fetch(cfg().RANK_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: hdr(), body: JSON.stringify(body) });
    if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch { /* ignore */ } throw new Error(m || 'rpc'); }
    try { return await r.json(); } catch { return null; }
  };
  const auth = () => ({ p_uid: me().uid, p_secret: me().secret });
  const KINDS = [['forum', '💬', 'Forum', 'Forum'], ['qa', '❓', 'Questions', 'Q&A'], ['project', '🚀', 'Projets', 'Projects']];
  const ago = (d) => { const s = (Date.now() - new Date(d).getTime()) / 1000; return s < 60 ? X('à l\'instant', 'just now') : s < 3600 ? Math.round(s / 60) + ' min' : s < 86400 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + X(' j', ' d'); };
  const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const av = (n, u) => `<span class="rk-av" style="background:hsl(${hue(u || n)} 55% 45%)">${esc([...String(n || '?')][0].toUpperCase())}</span>`;
  const errMsg = (e) => /slow_down/.test(e.message) ? X('Doucement : attends quelques secondes avant de republier.', 'Slow down: wait a few seconds before posting again.') : /forbidden/.test(e.message) ? X('Action non autorisée. Rejoins le classement pour participer.', 'Not allowed. Join the ranking to take part.') : X('Impossible pour le moment. Réessaie.', 'Not possible right now. Retry.');

  MODS.comm = {
    title: () => X('Communauté', 'Community'),
    render(el) {
      if (!online()) { el.innerHTML = `<p class="xmuted">${X('La communauté arrive bientôt.', 'The community is coming soon.')}</p>`; return; }
      let kind = 'forum', stack = [];
      const setBack = () => { MODS.comm.back = stack.length ? () => { const f = stack.pop(); setBack(); f(); return true; } : null; };
      const push = (f) => { stack.push(f); setBack(); };

      async function list() {
        stack = []; setBack(); $('#xtitle').textContent = MODS.comm.title();
        el.innerHTML = `<div class="xchips">${KINDS.map((k) => `<button type="button" class="xchip${k[0] === kind ? ' on' : ''}" data-k="${k[0]}">${k[1]} ${X(k[2], k[3])}</button>`).join('')}</div>
          <div class="xrow wrap"><button type="button" class="btn-main" data-do="new">＋ ${kind === 'qa' ? X('Poser une question', 'Ask a question') : kind === 'project' ? X('Partager un projet', 'Share a project') : X('Nouveau sujet', 'New topic')}</button></div><div id="cL"><p class="xmuted">${X('Chargement…', 'Loading…')}</p></div>`;
        try {
          const rows = await get(`posts_public?select=id,uid,name,kind,title,answers,solved,created_at&kind=eq.${kind}&order=created_at.desc&limit=50`);
          $('#cL', el).innerHTML = rows.length ? rows.map((p) => `<button type="button" class="xpost" data-p="${p.id}">${av(p.name, p.uid)}<span><b>${esc(p.title)}</b><small>${esc(p.name)} · ${ago(p.created_at)} · 💬 ${p.answers}${p.solved ? ' · ✅' : ''}</small></span></button>`).join('') : `<p class="xmuted">${X('Rien ici pour l\'instant : lance la discussion !', 'Nothing here yet: start the conversation!')}</p>`;
        } catch { $('#cL', el).innerHTML = `<p class="xerr">${X('Connexion impossible. Réessaie plus tard.', 'Connection failed. Try again later.')}</p>`; }
      }

      function composer() {
        if (!stack.length) push(list); const m = me();
        const p = getProfile();
        if (!m.on || !m.uid) {
          el.innerHTML = `<p class="xmuted">${X('Pour publier, rejoins le classement : c\'est ton identité anonyme dans la communauté (prénom + score).', 'To post, join the ranking: it\'s your anonymous identity in the community (first name + score).')}</p>
            ${p.name ? '' : `<input class="xin" id="cName" maxlength="24" placeholder="${X('Ton prénom', 'Your first name')}">`}<button type="button" class="btn-main" id="cJoin">🏆 ${X('Rejoindre le classement', 'Join the ranking')}</button><p class="xmuted" id="rkMsg"></p>`;
          $('#cJoin', el).onclick = async () => { const n = $('#cName', el); if (n && n.value.trim()) setProfile({ name: n.value.trim() }); if (!getProfile().name) return; await JT.rank.act('join'); if (me().on) composer(); };
          return;
        }
        el.innerHTML = `<h3 class="xh">${kind === 'qa' ? X('Ta question', 'Your question') : kind === 'project' ? X('Ton projet', 'Your project') : X('Ton sujet', 'Your topic')}</h3>
          <input class="xin" id="cT" maxlength="120" placeholder="${X('Titre', 'Title')}"><textarea class="xin" id="cB" rows="6" maxlength="2000" placeholder="${X('Explique en détail…', 'Explain in detail…')}"></textarea>
          ${kind === 'project' ? `<input class="xin" id="cLk" maxlength="300" inputmode="url" placeholder="${X('Lien du projet (https://…)', 'Project link (https://…)')}">` : ''}
          <p class="xmuted">${X('Sois respectueux. N\'écris jamais de mot de passe, téléphone ou adresse. Tout contenu peut être signalé et masqué.', 'Be respectful. Never write passwords, phone numbers or addresses. Any content can be reported and hidden.')}</p>
          <button type="button" class="btn-main" id="cGo">${X('Publier', 'Publish')}</button><p class="xerr" id="cErr"></p>`;
        $('#cGo', el).onclick = async () => {
          const t = $('#cT', el).value.trim(), b = $('#cB', el).value.trim(), l = $('#cLk', el) ? $('#cLk', el).value.trim() : '';
          if (t.length < 4 || !b) { $('#cErr', el).textContent = X('Titre (4 caractères min.) et texte requis.', 'Title (4+ chars) and text required.'); return; }
          if (l && !/^https?:\/\//i.test(l)) { $('#cErr', el).textContent = X('Le lien doit commencer par https://', 'The link must start with https://'); return; }
          $('#cGo', el).disabled = true;
          try { const id = await rpc('post_create', { ...auth(), p_kind: kind, p_title: t, p_body: b, p_link: l || null }); toast(X('Publié ✔', 'Published ✔')); stack = []; detail(id); } catch (e) { $('#cErr', el).textContent = errMsg(e); $('#cGo', el).disabled = false; }
        };
      }

      async function detail(id) {
        if (!stack.length) push(list); el.innerHTML = `<p class="xmuted">${X('Chargement…', 'Loading…')}</p>`;
        let post, reps;
        try { [post] = await get(`posts_public?select=*&id=eq.${+id}`); reps = await get(`replies_public?select=*&post_id=eq.${+id}&order=best.desc,created_at.asc`); } catch { el.innerHTML = `<p class="xerr">${X('Connexion impossible.', 'Connection failed.')}</p>`; return; }
        if (!post) { el.innerHTML = `<p class="xmuted">${X('Ce message n\'existe plus.', 'This post no longer exists.')}</p>`; return; }
        const mine = me().uid === post.uid;
        const lnk = /^https?:\/\//.test(post.link || '') ? `<p><a href="${esc(post.link)}" target="_blank" rel="noopener noreferrer nofollow ugc">🔗 ${esc(post.link)}</a></p>` : '';
        el.innerHTML = `<div class="xpostfull"><div class="xwho" data-u="${esc(post.uid)}">${av(post.name, post.uid)}<span><b>${esc(post.name)}</b><small>${ago(post.created_at)}${post.solved ? ' · ✅ ' + X('résolu', 'solved') : ''}</small></span></div>
          <h3 class="xq">${esc(post.title)}</h3><p class="xbodytxt">${esc(post.body).replace(/\n/g, '<br>')}</p>${lnk}
          <div class="xrow wrap">${mine ? `<button type="button" class="btn-line" data-del="post:${post.id}">🗑 ${X('Supprimer', 'Delete')}</button>` : `<button type="button" class="btn-line" data-rep="post:${post.id}">🚩 ${X('Signaler', 'Report')}</button>`}</div></div>
          <h3 class="xh">${reps.length} ${X('réponse(s)', 'reply(ies)')}</h3>
          ${reps.map((r) => `<div class="xreply${r.best ? ' best' : ''}"><div class="xwho" data-u="${esc(r.uid)}">${av(r.name, r.uid)}<span><b>${esc(r.name)}</b><small>${ago(r.created_at)}${r.best ? ' · ✅ ' + X('meilleure réponse', 'best answer') : ''}</small></span></div><p class="xbodytxt">${esc(r.body).replace(/\n/g, '<br>')}</p>
            <div class="xrow wrap">${mine && !r.best && r.uid !== post.uid ? `<button type="button" class="btn-line" data-best="${r.id}">✅ ${X('Meilleure réponse', 'Best answer')}</button>` : ''}${me().uid === r.uid ? `<button type="button" class="btn-line" data-del="reply:${r.id}">🗑</button>` : `<button type="button" class="btn-line" data-rep="reply:${r.id}">🚩</button>`}</div></div>`).join('')}
          <textarea class="xin" id="rB" rows="3" maxlength="1500" placeholder="${X('Ta réponse…', 'Your reply…')}"></textarea><button type="button" class="btn-main" id="rGo">${X('Répondre', 'Reply')}</button><p class="xerr" id="rErr"></p>`;
        $('#rGo', el).onclick = async () => {
          const b = $('#rB', el).value.trim(); if (!b) return;
          if (!me().on) { $('#rErr', el).textContent = X('Rejoins le classement pour répondre (Communauté → Nouveau sujet).', 'Join the ranking to reply (Community → New topic).'); return; }
          $('#rGo', el).disabled = true;
          try { await rpc('reply_create', { ...auth(), p_post: post.id, p_body: b }); detail(post.id); } catch (e) { $('#rErr', el).textContent = errMsg(e); $('#rGo', el).disabled = false; }
        };
        el.onclick = async (e) => {
          const b = e.target.closest('[data-best],[data-del],[data-rep],[data-u]'); if (!b) return generic(e);
          if (b.dataset.u && !b.closest('button')) { profile(b.dataset.u, () => detail(post.id)); return; }
          try {
            if (b.dataset.best) { await rpc('mark_best', { ...auth(), p_post: post.id, p_reply: +b.dataset.best }); detail(post.id); }
            else if (b.dataset.del) { if (!confirm(X('Supprimer ?', 'Delete?'))) return; const [k, i] = b.dataset.del.split(':'); await rpc('delete_item', { ...auth(), p_kind: k, p_id: +i }); toast(X('Supprimé', 'Deleted')); if (k === 'post') { stack = []; list(); } else { detail(post.id); } }
            else if (b.dataset.rep) { if (!me().on) { toast(X('Rejoins le classement pour signaler.', 'Join the ranking to report.')); return; } const [k, i] = b.dataset.rep.split(':'); await rpc('report_item', { ...auth(), p_kind: k, p_id: +i }); toast(X('Merci, signalé.', 'Thanks, reported.')); }
          } catch (er) { toast(errMsg(er)); }
        };
      }

      async function profile(uid, back) {
        push(back || list); el.innerHTML = `<p class="xmuted">${X('Chargement…', 'Loading…')}</p>`;
        try {
          const [p] = await get(`profiles_public?select=*&uid=eq.${encodeURIComponent(uid)}`);
          const posts = await get(`posts_public?select=id,title,kind,answers,solved&uid=eq.${encodeURIComponent(uid)}&limit=10`);
          if (!p) { el.innerHTML = `<p class="xmuted">${X('Profil introuvable.', 'Profile not found.')}</p>`; return; }
          const L = JT.rank.leagueOf(p.xp | 0).cur;
          el.innerHTML = `<div class="xprof">${av(p.name, p.uid)}<h3>${esc(p.name)}</h3><p>${L.e} ${esc(EN ? ({ Bronze: 'Bronze', Argent: 'Silver', Or: 'Gold', 'Légendaire': 'Legend' })[L.n] : L.n)} · ${p.xp} XP · ${p.chapters} ${X('chapitres', 'chapters')}</p></div>
            <h3 class="xh">${X('Ses publications', 'Their posts')}</h3>${posts.length ? posts.map((x) => `<button type="button" class="xpost" data-p="${x.id}"><span><b>${esc(x.title)}</b><small>💬 ${x.answers}${x.solved ? ' · ✅' : ''}</small></span></button>`).join('') : `<p class="xmuted">${X('Aucune publication.', 'No posts.')}</p>`}`;
          el.onclick = generic;
        } catch { el.innerHTML = `<p class="xerr">${X('Connexion impossible.', 'Connection failed.')}</p>`; }
      }

      function generic(e) {
        const k = e.target.closest('[data-k]'), p = e.target.closest('[data-p]'), d = e.target.closest('[data-do]');
        if (k) { kind = k.dataset.k; list(); } else if (p) detail(p.dataset.p); else if (d) composer();
      }
      el.onclick = generic;
      MODS.comm.start = null;
      list();
    },
  };
})();
