// Sito Perrone e Lafratta: JavaScript puro, nessuna libreria e nessun build.
// Senza database collegato il sito si apre in ANTEPRIMA (dati di esempio, ordini disattivati).
(() => {
  'use strict';
  const C = window.OLIO_CONFIG || {}, F = C.firebase || {};
  const LIVE = !!F.apiKey && !/INSERISCI/.test(F.apiKey);   // il database è stato configurato?
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = n => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIZES = '(min-width:760px) 340px, 90vw';

  let P = null, errDb = false, db = null, D = null, invio = false, visti = false, tt;
  const sel = {}, mostrati = new Map();
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('olio_carrello') || '{}') || {}; } catch (e) { cart = {}; }
  const salva = () => { try { localStorage.setItem('olio_carrello', JSON.stringify(cart)); } catch (e) { /* memoria del browser non disponibile */ } };

  // Dati di anteprima: usati SOLO se il database non è ancora collegato.
  if (!LIVE) P = {
    grande: { nome: 'Bottiglia grande', formato: '0,75 L (750 ml)', prezzo: 10, disponibili: 19, ordine: 1 },
    piccola: { nome: 'Bottiglia piccola', formato: '0,50 L (500 ml)', prezzo: 6, disponibili: 3, ordine: 2 }
  };

  const ids = () => Object.keys(P || {}).sort((a, b) => (P[a].ordine || 0) - (P[b].ordine || 0));
  const disp = id => Math.max(0, Math.floor(Number(P && P[id] && P[id].disponibili) || 0));
  const cent = id => Math.round(Number(P[id].prezzo) * 100);
  const inCart = () => Object.keys(cart).filter(id => P && P[id]);
  const nPezzi = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const sub = () => inCart().reduce((t, id) => t + cent(id) * cart[id], 0);
  const sped = () => (typeof C.spedizione === 'number' ? Math.round(C.spedizione * 100) : 0);
  const spedTxt = () => (typeof C.spedizione === 'number' ? euro(C.spedizione) : 'da concordare');

  // Il carrello non può mai superare la disponibilità reale (si riallinea a ogni aggiornamento del database).
  function allinea() {
    if (!P) return;
    for (const id of Object.keys(cart)) {
      const d = disp(id);
      if (!P[id] || d <= 0 || !(cart[id] > 0)) delete cart[id];
      else cart[id] = Math.min(Math.floor(cart[id]), d);
    }
    salva();
  }

  const pic = (id, alt, sizes, lazy) => `<picture><source type="image/webp" srcset="img/${esc(id)}-600.webp 600w, img/${esc(id)}-1100.webp 1100w" sizes="${sizes}"><img src="img/${esc(id)}-1100.jpg" width="1100" height="1467" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}></picture>`;

  // Il totale "scorre" fino al nuovo valore (senza animazione se il sistema chiede meno movimento).
  function conta(el, a) {
    const da = mostrati.has(el) ? mostrati.get(el) : a, k = (el._k = (el._k || 0) + 1);
    mostrati.set(el, a);
    if (reduce || da === a) { el.textContent = euro(a / 100); return; }
    const t0 = performance.now();
    const passo = t => {
      if (el._k !== k) return;
      const x = Math.min((t - t0) / 450, 1);
      el.textContent = euro((da + (a - da) * (1 - Math.pow(1 - x, 3))) / 100);
      if (x < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  function renderHero() {
    const n = P ? ids().reduce((t, id) => t + disp(id), 0) : 0;
    $('#resto').textContent = P && !errDb ? (n > 0 ? `: ${n} bottigli${n === 1 ? 'a ancora disponibile' : 'e ancora disponibili'}` : ': bottiglie esaurite') : '';
  }

  function renderNegozio() {
    const el = $('#prodotti');
    if (errDb && !P) { el.innerHTML = '<p class="msg">Non riusciamo a leggere la disponibilità in questo momento. Riprova tra poco.</p>'; return; }
    if (!P) { el.innerHTML = '<p class="msg">Caricamento delle bottiglie…</p>'; return; }
    if (!ids().length) { el.innerHTML = '<p class="msg">Nessuna bottiglia disponibile al momento.</p>'; return; }
    el.innerHTML = ids().map((id, i) => {
      const p = P[id], d = disp(id), max = d - (cart[id] || 0);
      const q = sel[id] = Math.min(Math.max(sel[id] || 1, 1), Math.max(max, 1));
      return `<div class="rv${visti ? ' in' : ''}" style="--d:${i * 0.12}s"><article class="card${d ? '' : ' out'}" data-id="${esc(id)}">
        <div class="ph">${pic(id, `${p.nome} (${p.formato}): olio extravergine di oliva, etichetta Uliveti Lafratta Perrone, campagna 2026`, SIZES, true)}${d ? '' : '<span class="rib">ESAURITO</span>'}</div>
        <div class="cb"><h3>${esc(p.nome)}</h3><p class="fm">${esc(p.formato)}</p><p class="pr">${euro(Number(p.prezzo))}</p>
        <p class="av">${d ? `Disponibili: <b>${d}</b>` : 'Al momento non disponibile'}</p>
        ${d ? `<div class="step" role="group" aria-label="Quantità"><button data-a="meno" aria-label="Diminuisci la quantità">−</button><output aria-live="polite">${q}</output><button data-a="piu" aria-label="Aumenta la quantità">+</button></div>` : ''}
        <button class="btn btn-p add" data-a="add"${max > 0 ? '' : ' disabled'}>${d ? (max > 0 ? 'AGGIUNGI AL CARRELLO' : 'TUTTE NEL CARRELLO') : 'ESAURITO'}</button></div></article></div>`;
    }).join('');
    visti = true; osserva();
  }

  function renderCarrello() {
    const ks = inCart(), box = $('#righe');
    $('#badge').textContent = nPezzi();
    $('#cf').hidden = !ks.length;
    if (!P) box.innerHTML = `<p class="msg">${errDb ? 'Non riusciamo a leggere i prodotti.' : 'Caricamento…'}</p>`;
    else if (!ks.length) box.innerHTML = '<p class="msg">Il carrello è vuoto.</p><a class="btn btn-p" href="#negozio">Vai al negozio</a>';
    else box.innerHTML = ks.map(id => {
      const p = P[id], q = cart[id];
      return `<div class="ri" data-id="${esc(id)}">${pic(id, '', '64px', true)}
        <div><b>${esc(p.nome)}</b><span class="fm">${esc(p.formato)}</span><span class="fm">${euro(cent(id) / 100)} cad.</span>
        <div class="step"><button data-a="meno" aria-label="Diminuisci ${esc(p.nome)}"${q <= 1 ? ' disabled' : ''}>−</button><output>${q}</output><button data-a="piu" aria-label="Aumenta ${esc(p.nome)}"${q >= disp(id) ? ' disabled' : ''}>+</button></div></div>
        <div class="rs"><b>${euro(cent(id) * q / 100)}</b><button class="rm" data-a="togli" aria-label="Rimuovi ${esc(p.nome)} dal carrello">Rimuovi</button></div></div>`;
    }).join('');
    const s = P ? sub() : 0;
    for (const k of ['', '2']) { conta($('#sub' + k), s); $('#sped' + k).textContent = spedTxt(); conta($('#tot' + k), s + sped()); }
  }

  function renderOrdine() {
    const ks = inCart();
    $('#form-ordine').hidden = $('#colTot').hidden = !ks.length;
    $('#riep').innerHTML = !P ? '<p class="msg">Caricamento…</p>' : ks.length
      ? `<ul class="rg">${ks.map(id => `<li><span>${cart[id]} × ${esc(P[id].nome)}<small>${esc(P[id].formato)}</small><small>${euro(cent(id) / 100)} cad.</small></span><b>${euro(cent(id) * cart[id] / 100)}</b></li>`).join('')}</ul>`
      : '<p class="msg">Il carrello è vuoto. <a href="#negozio">Torna al negozio</a>.</p>';
  }

  function aggiorna() {
    allinea();
    $('#avviso').innerHTML = !LIVE ? '<p>Anteprima: il database non è ancora collegato, quindi le disponibilità sono di esempio e gli ordini sono disattivati.</p>'
      : errDb ? '<p>Collegamento al database non riuscito: la disponibilità potrebbe non essere aggiornata.</p>' : '';
    renderHero(); renderNegozio(); renderCarrello(); renderOrdine();
  }

  // Comparsa graduale durante lo scorrimento (solo per gli elementi della pagina visibile).
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 }) : null;
  function osserva() { $$('.view.on .rv:not(.in)').forEach(el => (io ? io.observe(el) : el.classList.add('in'))); }

  // Pagine: home, negozio, ordine (indirizzo con #).
  const VISTE = ['home', 'negozio', 'ordine'];
  function route(primo) {
    const h = (location.hash || '#home').slice(1), v = VISTE.includes(h) ? h : 'home';
    $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    $$('#nav a').forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + v));
    $('#header').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
    $('#conferma').hidden = true; $('#ord').hidden = false;   // dopo una conferma, tornando qui si riparte da zero
    chiudiCarrello(false);
    scrollTo(0, 0); osserva();
    if (primo !== true) $('#main').focus({ preventScroll: true });
  }
  addEventListener('hashchange', () => route());

  // Carrello a scorrimento
  const cartEl = $('#cart'), ov = $('#ov');
  function apriCarrello() { cartEl.classList.add('open'); ov.classList.add('open'); cartEl.setAttribute('aria-hidden', 'false'); $('#chiudi').focus(); }
  function chiudiCarrello(ridaiFocus) {
    if (!cartEl.classList.contains('open')) return;
    cartEl.classList.remove('open'); ov.classList.remove('open'); cartEl.setAttribute('aria-hidden', 'true');
    if (ridaiFocus !== false) $('#cartbtn').focus();
  }
  $('#cartbtn').onclick = apriCarrello; $('#modifica').onclick = apriCarrello;
  $('#chiudi').onclick = () => chiudiCarrello(); ov.onclick = () => chiudiCarrello();
  cartEl.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) chiudiCarrello(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') chiudiCarrello(); });
  $('#burger').onclick = () => { const o = $('#header').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); };

  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }

  // Un solo ascoltatore per tutti i pulsanti + / − / aggiungi / rimuovi (negozio e carrello).
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const r = b.closest('[data-id]'), id = r && r.dataset.id, a = b.dataset.a, dalCarrello = !!b.closest('.ri');
    if (!id || !P || !P[id]) return;
    if (a === 'piu' || a === 'meno') {
      const d = a === 'piu' ? 1 : -1;
      if (dalCarrello) { cart[id] = Math.min(Math.max((cart[id] || 1) + d, 1), disp(id)); salva(); aggiorna(); }
      else { const max = Math.max(disp(id) - (cart[id] || 0), 1); sel[id] = Math.min(Math.max((sel[id] || 1) + d, 1), max); r.querySelector('output').textContent = sel[id]; }
    } else if (a === 'togli') { delete cart[id]; salva(); aggiorna(); }
    else if (a === 'add') {
      const q = Math.min(sel[id] || 1, disp(id) - (cart[id] || 0));
      if (q < 1) return;
      cart[id] = (cart[id] || 0) + q; sel[id] = 1; salva(); aggiorna();
      toast(`Aggiunto al carrello: ${q} × ${P[id].nome}`);
      const nb = $(`.card[data-id="${id}"] .add`);
      if (nb) { nb.classList.add('ok'); setTimeout(() => nb.classList.remove('ok'), 1300); }
      const bd = $('#badge'); bd.classList.remove('bump'); void bd.offsetWidth; bd.classList.add('bump');
    }
  });

  // Registrazione dell'ordine: prima si prenotano le bottiglie, poi si scrive l'ordine.
  async function registra(v) {
    const { ref, runTransaction, push, set, serverTimestamp } = D;
    const righe = [], mancanti = [];
    // Una riga alla volta, con una transazione: è il server a decidere chi arriva prima, quindi non si vende mai più di quanto c'è.
    for (const id of inCart()) {
      const q = cart[id];
      let r = null;
      try { r = await runTransaction(ref(db, `prodotti/${id}/disponibili`), cur => (cur === null ? cur : cur >= q ? cur - q : undefined)); } catch (e) { r = null; }
      if (r && r.committed && r.snapshot.exists()) righe.push({ id, nome: P[id].nome, formato: P[id].formato, qta: q, prezzo: Number(P[id].prezzo) });
      else mancanti.push(P[id].nome);
    }
    if (!righe.length) return { vuoto: true, mancanti };
    const nuovo = push(ref(db, 'ordini'));
    const tot = righe.reduce((t, r) => t + Math.round(r.prezzo * 100) * r.qta, 0) + sped();
    const ordine = { codice: nuovo.key.slice(-6).toUpperCase(), nome: v.nome.trim(), telefono: v.telefono.trim(), email: v.email.trim(), indirizzo: (v.indirizzo || '').trim(), righe, spedizione: typeof C.spedizione === 'number' ? C.spedizione : 'da concordare', totale: tot / 100, creato: serverTimestamp() };
    try { await set(nuovo, ordine); } catch (e) { await set(nuovo, ordine); }   // secondo tentativo se la rete è instabile
    return { ordine, mancanti };
  }

  function conferma(o, mancanti) {
    o.righe.forEach(r => delete cart[r.id]); salva();
    const c = $('#conferma');
    c.innerHTML = `<h2>Ordine registrato</h2><p>Codice ordine</p><p class="cod">${esc(o.codice)}</p>
      <ul class="rg">${o.righe.map(r => `<li><span>${r.qta} × ${esc(r.nome)}<small>${esc(r.formato)}</small></span><b>${euro(r.prezzo * r.qta)}</b></li>`).join('')}</ul>
      <p><b>Totale ${euro(o.totale)}</b>${typeof o.spedizione === 'number' ? '' : ' (spedizione da concordare)'}</p>
      ${mancanti.length ? `<p class="warn">Non erano più disponibili e non sono nell’ordine: ${esc(mancanti.join(', '))}.</p>` : ''}
      <p>${esc(C.messaggioOrdine || '')}</p>
      ${/^https:\/\//.test(C.pagamentoUrl || '') ? `<p><a class="btn btn-gold big" href="${esc(C.pagamentoUrl)}" rel="noopener">Procedi al pagamento</a></p>` : ''}
      <p><a class="btn btn-g" href="#negozio">Torna al negozio</a></p>`;
    $('#ord').hidden = true; c.hidden = false; c.focus(); scrollTo(0, 0);
  }

  $('#form-ordine').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (invio) return;
    const f = ev.target, v = Object.fromEntries(new FormData(f)), er = {};
    if ((v.nome || '').trim().length < 3) er.nome = 'Inserisci nome e cognome.';
    if (!/^[+\d][\d\s().\/-]{5,19}$/.test((v.telefono || '').trim())) er.telefono = 'Inserisci un numero di telefono valido.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v.email || '').trim())) er.email = 'Inserisci un indirizzo email valido.';
    if (!v.consenso) er.consenso = 'Per procedere devi dare il consenso.';
    for (const k of ['nome', 'telefono', 'email', 'consenso']) { $('#e-' + k).textContent = er[k] || ''; f.elements[k].setAttribute('aria-invalid', String(!!er[k])); }
    const primo = Object.keys(er)[0];
    if (primo) { f.elements[primo].focus(); return; }
    const gen = $('#e-gen');
    if (!LIVE || !db) { gen.textContent = 'Il database non è ancora collegato: gli ordini non sono attivi.'; return; }
    if (!inCart().length) return;
    invio = true; gen.textContent = '';
    const bt = f.querySelector('button[type=submit]'); bt.disabled = true; bt.textContent = 'Registrazione in corso…';
    try {
      const r = await registra(v);
      if (r.vuoto) gen.textContent = `Non è stato possibile prenotare: ${r.mancanti.join(', ')} non più disponibile. Controlla il carrello.`;
      else conferma(r.ordine, r.mancanti);
    } catch (e) {
      gen.textContent = 'Non siamo riusciti a registrare l’ordine. Prima di riprovare contattaci, così verifichiamo che non risulti già prenotato.';
    }
    invio = false; bt.disabled = false; bt.textContent = 'Conferma ordine';
    aggiorna();
  });

  // Collegamento a Firebase: la disponibilità si aggiorna in tempo reale.
  async function collega() {
    try {
      const B = 'https://www.gstatic.com/firebasejs/10.12.2/';
      const [{ initializeApp }, d] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-database.js')]);
      D = d; db = D.getDatabase(initializeApp(F));
      D.onValue(D.ref(db, 'prodotti'), s => { P = s.val() || {}; errDb = false; aggiorna(); }, () => { errDb = true; aggiorna(); });
    } catch (e) { errDb = true; aggiorna(); }
  }

  aggiorna(); route(true);
  if (LIVE) collega();
})();
