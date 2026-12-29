/*
 * À petit feu : jeu de cartes pour deux adultes, sur un seul téléphone. Aucune dépendance.
 * La partie vit dans sessionStorage (effacée avec l'onglet). Seuls les pense-bêtes de surprise,
 * gardés à la demande, et les cartes écrites par le couple vont dans localStorage. Rien n'est envoyé sur Internet.
 */
(function () {
  'use strict';
  const app = document.getElementById('app'), dlg = document.getElementById('pause');
  const NIVEAUX = {
    1: ['Étincelle', 'Regards, confidences, premiers frissons'],
    2: ['Braise', 'Massages, mains baladeuses, un vêtement en moins'],
    3: ['Flamme', 'Baisers, ordres et interdits'],
    4: ['Flamme bleue', 'Corps à corps, sans se presser'],
    5: ['Brasier', 'Défis en trois actes, prise de contrôle']
  };
  const REPONSES = [['oui', 'J’en ai envie'], ['ok', 'Pourquoi pas'], ['non', 'Pas ce soir']];
  const CHANCE_SURPRISE = .3, CLE = 'apf.partie', BONS = 'apf.bons', PERSO = 'apf.cartes', MAX_PERSO = 60;
  const MAX = 5, BRULANT = 4; /* le mode brûlant ne tire rien en dessous de ce niveau */
  let D, S, chrono = 0, veille = null, sonCtx = null;

  /* ---------- Outils ---------- */
  const $ = function (s) { return app.querySelector(s); };
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  const melange = function (a) { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); const t = a[k]; a[k] = a[j]; a[j] = t; } return a; };
  const hasard = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  const calme = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; };
  const lire = function (m, k) { try { return JSON.parse(m.getItem(k)); } catch (e) { return null; } };
  const ecrire = function (m, k, v) { try { if (v === null) m.removeItem(k); else m.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const garder = function () { ecrire(sessionStorage, CLE, S); };
  const vibre = function (m) { if (navigator.vibrate) try { navigator.vibrate(m); } catch (e) { /* refusé : sans importance */ } };
  const voyelle = function (n) { return /^[aeiouy]/i.test(n.normalize('NFD').replace(/^œ/i, 'o')); };
  /* « de {toi} » devient « d’Alex » ou « de Léa » */
  const phrase = function (t, moi, toi) {
    const nom = function (n) { return '<b>' + esc(n) + '</b>'; };
    return esc(t).replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/\b([dD]|[qQ]u)e \{toi\}/g, function (m, x) { return x + (voyelle(toi) ? '’' : 'e ') + nom(toi); })
      .replace(/\{toi\}/g, function () { return nom(toi); }).replace(/\{moi\}/g, function () { return nom(moi); });
  };
  const de = function (n) { return (voyelle(n) ? 'd’' : 'de ') + esc(n); };
  /* Cartes écrites par le couple : « @ » y tient lieu du prénom de l'autre */
  const perso = function () { const l = lire(localStorage, PERSO); return Array.isArray(l) ? l : []; };
  const carte = function (id) { return D.cartes.concat(D.surprises, perso()).find(function (c) { return c.id === id; }); };
  function note(freq, quand, duree) {
    if (S && S.muet) return;
    try {
      sonCtx = sonCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (sonCtx.state === 'suspended') sonCtx.resume();
      const o = sonCtx.createOscillator(), g = sonCtx.createGain(), t = sonCtx.currentTime + quand;
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
      o.connect(g).connect(sonCtx.destination); o.start(t); o.stop(t + duree);
    } catch (e) { /* pas de son sur cet appareil */ }
  }
  async function eveille(oui) {
    try {
      if (oui && !veille && navigator.wakeLock) { veille = await navigator.wakeLock.request('screen'); veille.addEventListener('release', function () { veille = null; }); }
      if (!oui && veille) await veille.release();
    } catch (e) { veille = null; }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S && S.ecran === 'jeu') eveille(true); });

  /** Affiche un écran. n : niveau de chaleur du décor (0 à 4). */
  function ecran(nom, html, n) {
    clearInterval(chrono); chrono = 0;
    document.body.dataset.n = n || 0;
    app.className = nom; app.innerHTML = html;
    if (S) { S.ecran = nom; }
    eveille(nom === 'jeu');
    scrollTo(0, 0);
    const h = $('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  const clic = function (s, f) { app.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };

  /* ---------- Entrée ---------- */
  function seuil() {
    ecran('seuil', '<div class="centre">' + Dessins.flamme('petite') + '<h1>Réservé aux adultes</h1>' +
      '<p>Un jeu de séduction et de tendresse, pour deux personnes majeures qui ont toutes les deux envie d’y jouer.</p></div>' +
      '<div class="bas"><button id="oui">J’ai 18 ans ou plus</button><button id="non" class="doux">Quitter</button></div>');
    clic('#oui', function () { ecrire(sessionStorage, 'apf.majeur', 1); accueil(); });
    clic('#non', function () { ecran('seuil', '<div class="centre"><h1>À bientôt</h1><p>Tu peux fermer cette page.</p></div>'); });
  }

  function accueil() {
    S = null; ecrire(sessionStorage, CLE, null);
    const bons = lire(localStorage, BONS) || [];
    ecran('accueil', '<div class="centre">' + Dessins.embleme + '<h1>À petit feu</h1><p class="accroche">Deux joueurs, un téléphone, et toute la soirée pour faire monter la température.</p></div>' +
      '<div class="bas"><button id="go">Craquer une allumette</button>' +
      (bons.length ? '<button id="bons" class="doux">Surprises à offrir (' + bons.length + ')</button>' : '') +
      '<button id="perso" class="doux">Vos propres cartes' + (perso().length ? ' (' + perso().length + ')' : '') + '</button>' +
      '<button id="regles" class="lien">Comment on joue</button></div>');
    clic('#perso', function () { mesCartes(); }); clic('#go', function () { prenoms(); }); clic('#regles', regles); clic('#bons', mesBons);
  }

  function regles() {
    ecran('regles', '<h1>Comment on joue</h1><ol>' +
      '<li><b>Vos envies d’abord.</b> Chacun répond en secret. Ce que l’un écarte ne sortira pas, et le jeu ne dit jamais qui a dit non.</li>' +
      '<li><b>À tour de rôle,</b> grattez une allumette, lisez la carte à voix haute et suivez-la si elle vous plaît à tous les deux.</li>' +
      '<li><b>Pas envie ?</b> Prenez-en une autre. C’est sans pénalité et sans explication.</li>' +
      '<li><b>Les surprises</b> rejoignent votre pile sans être lues. À la fin, la plus grosse pile gagne : l’autre en pioche deux au hasard et choisit celle qu’il offrira dans les semaines à venir. À égalité, chacun en offre une.</li></ol>' +
      '<p class="encart"><b>Stop veut dire stop.</b> Un oui peut changer à tout moment. Le bouton Stop, en haut de l’écran, arrête tout. Rien n’est imposé, à aucun moment.</p>' +
      '<p class="note">Vos réponses s’effacent quand vous fermez l’onglet. Vos propres cartes restent sur ce téléphone jusqu’à ce que vous les effaciez. Rien n’est envoyé sur Internet.</p>' +
      '<div class="bas"><button id="ret">Compris</button></div>');
    clic('#ret', accueil);
  }

  function mesBons() {
    const bons = lire(localStorage, BONS) || [];
    ecran('bons', '<h1>Surprises à offrir</h1><p>À lire seulement par la personne qui offre.</p><div class="liste">' + bons.map(function (b, i) {
      const c = carte(b.id);
      return c ? '<details class="papier" style="--c:var(--c' + c.niveau + ')"><summary>' + esc(b.par) + ' prépare une surprise pour ' + esc(b.pour) + '</summary><h2>' + esc(c.titre) + '</h2><p>' + esc(c.texte) +
        '</p><button class="fait" data-i="' + i + '">Surprise offerte, l’effacer</button></details>' : '';
    }).join('') + '</div><div class="bas"><button id="ret" class="doux">Retour</button></div>');
    clic('#ret', accueil);
    clic('.fait', function (b) { bons.splice(+b.dataset.i, 1); ecrire(localStorage, BONS, bons.length ? bons : null); if (bons.length) mesBons(); else accueil(); });
  }

  function mesCartes(niv) {
    const l = perso();
    ecran('perso', '<h1>Vos propres cartes</h1><p>Écrivez-les et relisez-les à deux : vos limites secrètes ne s’y appliquent pas. Elles restent sur ce téléphone.</p>' +
      '<form id="f"><label>Titre<input name="titre" maxlength="30" autocomplete="off" placeholder="Facultatif"></label>' +
      '<label>Ce qu’il faut faire<textarea name="texte" maxlength="180" rows="3" aria-describedby="astuce"></textarea></label><p id="astuce" class="note">Écris @ pour le prénom de l’autre : « Embrasse @ ».</p>' +
      '<fieldset><legend>Niveau</legend><div class="opts quatre">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<label style="--c:var(--c' + n + ')"><input type="radio" name="niveau" value="' + n + '"' + (n === (niv || 4) ? ' checked' : '') + '><span>' + Dessins.flamme() + '<b>' + NIVEAUX[n][0] + '</b></span></label>';
      }).join('') + '</div></fieldset><p class="erreur" role="alert"></p><button>Ajouter la carte</button></form>' +
      '<div class="liste">' + l.map(function (c) {
        return '<div class="papier" style="--c:var(--c' + c.niveau + ')"><h2>' + esc(c.titre) + '</h2><p>' + esc(c.texte) + '</p><button data-x="' + esc(c.id) + '" aria-label="Effacer la carte ' + esc(c.titre) + '">Effacer</button></div>';
      }).join('') + '</div><div class="bas"><button id="ret" class="doux">Retour</button></div>');
    clic('#ret', accueil);
    clic('[data-x]', function (b) { const reste = perso().filter(function (c) { return c.id !== b.dataset.x; }); ecrire(localStorage, PERSO, reste.length ? reste : null); mesCartes(niv); });
    $('#f').onsubmit = function (e) {
      e.preventDefault();
      const t = e.target.texte.value.trim().replace(/\s+/g, ' '), n = +e.target.niveau.value, tous = perso();
      const dire = function (m) { $('.erreur').textContent = m; };
      if (!t) { dire('Écrivez d’abord ce qu’il faut faire.'); e.target.texte.focus(); return; }
      if (tous.length >= MAX_PERSO) { dire('Vous avez déjà ' + MAX_PERSO + ' cartes. Effacez-en une pour continuer.'); return; }
      const c = { id: 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), niveau: n, type: 'perso', titre: e.target.titre.value.trim() || 'Rien que pour nous', texte: t };
      if (!ecrire(localStorage, PERSO, [c].concat(tous))) { dire('Ce navigateur refuse de garder la carte, peut-être à cause de la navigation privée.'); return; }
      mesCartes(n);
    };
  }

  /* ---------- Préparation ---------- */
  function prenoms(noms) {
    noms = noms || ['', ''];
    ecran('prenoms', '<h1>Qui joue ce soir ?</h1><form id="f">' + [0, 1].map(function (i) {
      return '<label>' + (i ? 'Et' : 'Prénom') + '<input name="n' + i + '" maxlength="14" autocomplete="off" autocapitalize="words" value="' + esc(noms[i]) + '" placeholder="' + (i ? 'Son prénom ou un surnom' : 'Ton prénom ou un surnom') + '"></label>';
    }).join('') + '<p class="erreur" role="alert"></p><div class="bas"><button>Continuer</button><button type="button" id="ret" class="lien">Retour</button></div></form>');
    clic('#ret', accueil);
    $('#f').onsubmit = function (e) {
      e.preventDefault();
      const n = [0, 1].map(function (i) { return e.target['n' + i].value.trim(); });
      const err = !n[0] || !n[1] ? 'Il faut deux prénoms pour commencer.' : n[0].toLowerCase() === n[1].toLowerCase() ? 'Choisissez deux prénoms différents.' : '';
      if (err) { $('.erreur').textContent = err; (n[0] ? e.target.n1 : e.target.n0).focus(); return; }
      S = { noms: n, rep: [{}, {}] }; soiree();
    };
  }

  function soiree() {
    const r = S.reglages || { cap: MAX, mode: 'montee', taille: 12 };
    const choix = function (nom, titre, l) {
      return '<fieldset><legend>' + titre + '</legend><div class="opts ' + nom + '">' + l.map(function (o) {
        return '<label' + (nom === 'cap' ? ' style="--c:var(--c' + o[0] + ')"' : '') + '><input type="radio" name="' + nom + '" value="' + o[0] + '"' + (String(r[nom]) === String(o[0]) ? ' checked' : '') + '><span>' + (nom === 'cap' ? Dessins.flamme() : '') + '<b>' + o[1] + '</b>' + (o[2] ? '<small>' + o[2] + '</small>' : '') + '</span></label>';
      }).join('') + '</div></fieldset>';
    };
    ecran('soiree', '<h1>Votre soirée</h1><form id="f">' +
      choix('cap', 'Jusqu’où, ce soir ?', [1, 2, 3, 4, 5].map(function (n) { return [n, NIVEAUX[n][0], NIVEAUX[n][1]]; })) +
      choix('mode', 'Comment monte la température ?', [['montee', 'À petit feu', 'D’un niveau au suivant, tout en douceur'], ['libre', 'Au gré des envies', 'Vous choisissez la pochette à chaque tour'], ['brulant', 'Rien que du brûlant', 'Seulement ' + NIVEAUX[4][0] + ' et ' + NIVEAUX[5][0] + ', dès la première carte']]) +
      choix('taille', 'Combien de temps ?', [[12, '12 cartes'], [20, '20 cartes'], [0, 'Sans fin']]) +
      '<div class="bas"><button>' + (S.pret ? 'Rejouer' : 'Vos envies, en secret') + '</button></div></form>');
    /* En mode brûlant, les premiers niveaux n'ont plus de sens : ils sont grisés */
    const accorder = function () {
      const f = $('#f'), b = f.mode.value === 'brulant';
      f.cap.forEach(function (i) { i.disabled = b && +i.value < BRULANT; });
      if (b && (!f.cap.value || +f.cap.value < BRULANT)) f.cap.value = MAX;
    };
    $('#f').mode.forEach(function (i) { i.onchange = accorder; });
    accorder();
    $('#f').onsubmit = function (e) {
      e.preventDefault();
      S.reglages = { cap: +e.target.cap.value, mode: e.target.mode.value, taille: +e.target.taille.value };
      if (S.pret) commencer(); else passer(0, function () { envies(0, 0); });
    };
  }

  /** Écran neutre pour confier le téléphone à quelqu'un. */
  function passer(i, suite, texte) {
    ecran('passer', '<div class="centre"><p>Le téléphone est pour</p><h1>' + esc(S.noms[i]) + '</h1><p>' + (texte || 'Réponds sans montrer l’écran. Le jeu ne dira jamais qui a écarté quoi.') + '</p></div>' +
      '<div class="bas"><button id="moi">C’est moi</button></div>', i ? 2 : 1);
    clic('#moi', suite);
  }

  function envies(i, k) {
    const th = D.themes.filter(function (t) { return utile(t.id); });
    if (k >= th.length) {
      if (i === 0) passer(1, function () { envies(1, 0); }); else accord();
      return;
    }
    const t = th[k], v = S.rep[i][t.id];
    ecran('envies', '<div class="points" role="img" aria-label="Question ' + (k + 1) + ' sur ' + th.length + '">' + th.map(function (x, j) { return '<i' + (j <= k ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
      '<div class="centre"><h1>' + esc(t.nom) + '</h1><p>' + esc(t.detail) + '</p></div><div class="bas">' +
      REPONSES.map(function (r) { return '<button data-r="' + r[0] + '" class="r-' + r[0] + (v === r[0] ? ' deja' : '') + '">' + r[1] + '</button>'; }).join('') +
      (k ? '<button id="prec" class="lien">Question précédente</button>' : '<button id="tout" class="lien">Répondre « Pourquoi pas » à tout</button>') + '</div>', i ? 2 : 1);
    clic('[data-r]', function (b) { S.rep[i][t.id] = b.dataset.r; envies(i, k + 1); });
    clic('#prec', function () { envies(i, k - 1); });
    clic('#tout', function () { th.forEach(function (x) { S.rep[i][x.id] = 'ok'; }); envies(i, th.length); });
  }
  /* Une question n'est posée que si une carte du soir ou une surprise en dépend */
  const bas = function () { return S.reglages.mode === 'brulant' ? BRULANT : 1; };
  const utile = function (id) { return D.cartes.concat(D.surprises).some(function (c) { return c.niveau >= bas() && c.niveau <= S.reglages.cap && (c.themes || []).includes(id); }); };
  const ecarte = function (id) { return S.rep.some(function (r) { return r[id] === 'non'; }); };
  const partage = function (id) { return S.rep.every(function (r) { return r[id] === 'oui'; }); };
  const permise = function (c) { return !(c.themes || []).some(ecarte); };

  function accord() {
    const l = D.themes.filter(function (t) { return utile(t.id) && partage(t.id); });
    ecran('accord', '<div class="centre"><h1>' + (l.length ? 'Vous en avez envie tous les deux' : 'C’est noté') + '</h1>' +
      (l.length ? '<ul class="communes">' + l.map(function (t) { return '<li>' + Dessins.flamme() + esc(t.nom) + '</li>'; }).join('') + '</ul><p>Ces cartes sortiront plus tôt. Le reste de vos réponses demeure secret.</p>'
        : '<p>Vos réponses demeurent secrètes. Tout ce que l’un de vous a écarté est sorti du jeu.</p>') + '</div>' +
      '<div class="bas"><button id="go">Commencer</button></div>', 3);
    clic('#go', commencer);
  }

  /* ---------- Partie ---------- */
  function paquet(n) {
    return D.cartes.concat(perso()).filter(function (c) { return c.niveau === n && permise(c); }).map(function (c) {
      return [Math.random() * (c.type === 'perso' ? .35 : (c.themes || []).some(partage) ? .55 : 1), c.id];
    }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }
  function commencer() {
    S.pret = true; S.tour = 0; S.actif = Math.random() < .5 ? 0 : 1; S.decal = 0; S.niv = bas(); S.piles = [[], []]; S.carte = null; S.dejaSurprise = false;
    S.paquets = {}; S.surprises = {};
    for (let n = bas(); n <= S.reglages.cap; n++) {
      S.paquets[n] = paquet(n);
      S.surprises[n] = melange(D.surprises.filter(function (c) { return c.niveau === n && permise(c); }).map(function (c) { return c.id; }));
    }
    tour();
  }
  function niveau() {
    const r = S.reglages;
    if (r.mode === 'libre') return S.niv;
    return Math.max(bas(), Math.min(r.cap, auto() + S.decal));
  }
  const auto = function () { const r = S.reglages, b = bas(); return Math.min(r.cap, b + Math.floor(r.taille ? S.tour * (r.cap - b + 1) / r.taille : S.tour / 6)); };
  const finie = function () { return S.reglages.taille && S.tour >= S.reglages.taille; };

  function tour() {
    if (finie()) { fin(); return; }
    const n = niveau(), moi = S.noms[S.actif], r = S.reglages;
    ecran('jeu', '<header><div class="scores">' + [0, 1].map(function (i) {
      return '<span class="' + (i === S.actif ? 'actif' : '') + '"><b>' + esc(S.noms[i]) + '</b><i aria-label="' + S.piles[i].length + ' surprise' + (S.piles[i].length > 1 ? 's' : '') + '">' + S.piles[i].length + '</i></span>';
    }).join('') + '</div><button id="stop">Stop</button></header>' +
      '<h2 class="qui">À toi, ' + esc(moi) + '</h2>' +
      '<div class="zone"></div>' +
      '<div class="piles" role="group" aria-label="Choisir une pochette">' + (r.cap > bas() ? Array.from({ length: r.cap - bas() + 1 }, function (_, i) {
        const k = bas() - 1 + i;
        return '<button data-p="' + (k + 1) + '" style="--c:var(--c' + (k + 1) + ')" aria-pressed="' + (k + 1 === n) + '">' + Dessins.flamme() + '<span>' + NIVEAUX[k + 1][0] + '</span></button>';
      }).join('') : '') + '</div><div class="bas"></div>' +
      '<div class="peigne" role="img" aria-label="' + (r.taille ? 'Carte ' + (S.tour + 1) + ' sur ' + r.taille : 'Carte ' + (S.tour + 1)) + '">' +
      (r.taille ? Array.from({ length: r.taille }, function (_, k) { return '<i class="' + (k < S.tour ? 'brulee' : k === S.tour ? 'encours' : '') + '"></i>'; }).join('') : '<span>Carte ' + (S.tour + 1) + '</span>') + '</div>', n);
    clic('#stop', pause);
    clic('[data-p]', function (b) { const p = +b.dataset.p; if (r.mode === 'libre') S.niv = p; else S.decal = p - auto(); tour(); });
    if (S.carte && S.carte.id && !carte(S.carte.id)) S.carte = null; /* carte effacée depuis un autre onglet */
    if (S.carte) ouvrir(true); else fermee();
    garder();
  }

  function fermee() {
    const n = niveau();
    $('.zone').innerHTML = '<div class="pochette" style="--c:var(--c' + n + ')"><div class="dedans"></div><div class="rabat">' +
      '<p class="marque">À petit feu</p>' + Dessins.motif(n) + '<p class="nom">' + NIVEAUX[n][0] + '</p></div>' +
      '<button class="grattoir" aria-label="Gratter une allumette et lire une carte ' + NIVEAUX[n][0] + '"><span>Gratte ici</span><em>' + Dessins.allumette + '</em></button></div>';
    $('.bas').innerHTML = '';
    const g = $('.grattoir'), a = g.querySelector('em');
    let x0 = null, fait = false;
    const partir = function () {
      if (fait) return; fait = true;
      g.classList.add('prend'); vibre(25); note(1320, 0, .12); note(1980, .05, .2);
      setTimeout(function () { if (g.isConnected) piocher(n); }, calme() ? 0 : 420);
    };
    g.onpointerdown = function (e) { x0 = e.clientX; try { g.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà relâché */ } };
    g.onpointermove = function (e) {
      if (x0 === null || fait) return;
      const d = e.clientX - x0, l = g.clientWidth;
      a.style.transform = 'translateX(' + Math.max(-l * .1, Math.min(l * .8, d)) + 'px) rotate(18deg)';
      g.classList.toggle('frotte', Math.abs(d) > 12);
      if (Math.abs(d) > l * .4) partir();
    };
    g.onpointerup = g.onpointercancel = function () { x0 = null; if (!fait) { a.style.transform = ''; g.classList.remove('frotte'); } };
    g.onclick = partir; /* un simple toucher ou le clavier suffit */
  }

  function piocher(n) {
    if (!S.dejaSurprise && S.surprises[n].length && Math.random() < CHANCE_SURPRISE) {
      const id = S.surprises[n].pop();
      S.piles[S.actif].push(id); S.dejaSurprise = true; S.carte = { surprise: n };
    } else {
      if (!S.paquets[n].length) { S.paquets[n] = paquet(n).filter(function (id) { return id !== S.derniere; }); }
      S.paquets[n] = S.paquets[n].filter(carte);
      if (!S.paquets[n].length) S.paquets[n] = paquet(n);
      S.carte = { id: S.paquets[n].shift() }; S.derniere = S.carte.id;
    }
    ouvrir(false); garder();
  }

  function ouvrir(direct) {
    const c = S.carte, moi = S.noms[S.actif], toi = S.noms[1 - S.actif];
    app.classList.add('ouverte');
    let p = $('.pochette');
    if (direct || !p) { fermee(); p = $('.pochette'); p.classList.add('direct'); }
    $('.grattoir').disabled = true;
    const d = $('.dedans');
    if (c.surprise) {
      p.style.setProperty('--c', 'var(--c' + c.surprise + ')');
      $('.qui').textContent = 'Une surprise pour ' + moi;
      d.innerHTML = '<div class="boite" aria-hidden="true">' + Dessins.flamme() + '</div><h3>Chut…</h3><p class="texte">Elle rejoint ta pile sans être lue. Tu en as maintenant <b>' + S.piles[S.actif].length + '</b>.</p>';
      $('.scores .actif i').textContent = S.piles[S.actif].length;
      $('.bas').innerHTML = '<button id="suite">Gratter une autre carte</button>';
      clic('#suite', function () { S.carte = null; tour(); });
    } else {
      const k = carte(c.id);
      p.style.setProperty('--c', 'var(--c' + k.niveau + ')');
      const genre = { geste: 'À toi', confidence: 'Confidence', choix: esc(toi) + ' décide', des: 'Coup de dés', duo: 'Tous les deux', suite: 'En trois actes', perso: 'Votre carte' }[k.type];
      d.innerHTML = '<p class="genre">' + genre + '</p><h3>' + esc(k.titre) + '</h3><p class="texte">' + phrase(k.type === 'perso' ? k.texte.replace(/@/g, '{toi}') : k.texte, moi, toi) + '</p><div class="plus"></div>';
      $('.bas').innerHTML = '<button id="fait">C’est fait</button><button id="autre" class="doux">Une autre</button>';
      clic('#fait', function () { S.carte = null; S.dejaSurprise = false; S.tour++; S.actif = 1 - S.actif; tour(); });
      clic('#autre', function () { S.carte = null; tour(); });
      extras(k);
    }
    requestAnimationFrame(function () { p.classList.add('ouverte'); });
    const h = d.querySelector('h3'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }

  /** Dés, choix du partenaire et minuteur. */
  function extras(k) {
    const z = $('.plus'), c = S.carte, temps = tempsDe(k);
    const minuteur = temps ? '<button class="minuteur" id="min"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle class="arc" cx="22" cy="22" r="18" pathLength="1"/></svg><span>' + duree(temps) + '</span></button>' : '';
    if (k.type === 'des') {
      z.innerHTML = '<div class="des" aria-live="polite">' + [0, 1, 2].map(function (i) { return '<span>' + (c.des ? esc(c.des[i]) : '?') + '</span>'; }).join('') + '</div><div class="outils"><button id="lancer">' + (c.des ? 'Relancer' : 'Lancer les dés') + '</button>' + (c.des ? minuteur : '') + '</div>';
      clic('#lancer', function (b) {
        const l = [D.des.gestes, D.des.zones, D.des.manieres].map(function (x) { return x[k.niveau]; });
        b.disabled = true; vibre([15, 40, 15, 40, 15]);
        let t = 0; const s = z.querySelectorAll('.des span'); z.querySelector('.des').classList.add('roule');
        const id = setInterval(function () {
          if (!b.isConnected) { clearInterval(id); return; }
          s.forEach(function (e, i) { e.textContent = hasard(l[i]); });
          if (++t > (calme() ? 0 : 7)) { clearInterval(id); c.des = l.map(hasard); garder(); extras(k); }
        }, 80);
      });
    } else if (k.type === 'suite') {
      const i = c.etape || 0, der = i === k.etapes.length - 1;
      z.innerHTML = '<p class="etape" aria-live="polite"><b>' + (i + 1) + '/' + k.etapes.length + '</b> ' + phrase(k.etapes[i][0], S.noms[S.actif], S.noms[1 - S.actif]) + '</p><div class="outils">' + minuteur + (der ? '' : '<button id="acte">Étape suivante</button>') + '</div>';
      clic('#acte', function () { clearInterval(chrono); chrono = 0; c.etape = i + 1; vibre(20); garder(); extras(k); const b = $('#acte') || $('#min'); if (b) b.focus({ preventScroll: true }); });
    } else if (k.type === 'choix') {
      z.innerHTML = '<div class="duel">' + k.choix.map(function (x, i) { return '<button data-c="' + i + '" aria-pressed="' + (c.choix === i) + '">' + esc(x) + '</button>'; }).join('') + '</div>' + (c.choix !== undefined ? minuteur : '');
      clic('[data-c]', function (b) { c.choix = +b.dataset.c; garder(); extras(k); });
    } else z.innerHTML = minuteur;
    clic('#min', function (b) {
      clearInterval(chrono);
      if (chrono) { chrono = 0; b.classList.remove('court'); b.style.removeProperty('--t'); b.lastChild.textContent = duree(temps); return; }
      note(660, 0, .01); /* débloque le son pendant le toucher */
      const fin = Date.now() + temps * 1000;
      b.classList.add('court');
      const pas = function () {
        const r = Math.max(0, fin - Date.now());
        b.style.setProperty('--t', r / (temps * 1000)); b.lastChild.textContent = duree(Math.ceil(r / 1000));
        if (!r) { clearInterval(chrono); chrono = 0; b.classList.remove('court'); b.lastChild.textContent = 'Temps écoulé… ou pas'; vibre([120, 80, 120]); note(523, 0, 1.1); note(659, .22, 1.1); note(784, .44, 1.6); }
      };
      chrono = setInterval(pas, 200); pas();
    });
  }
  /* Une carte en trois actes a une durée par acte */
  const tempsDe = function (k) { return k.etapes ? k.etapes[S.carte.etape || 0][1] : k.duree; };
  const duree = function (s) { return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + String(s % 60).padStart(2, '0') : ''); };

  function pause() {
    clearInterval(chrono); chrono = 0;
    const m = $('#min'); if (m) { m.classList.remove('court'); m.style.removeProperty('--t'); m.lastChild.textContent = duree(tempsDe(carte(S.carte.id))); }
    dlg.innerHTML = '<h2 id="ptitre">On s’arrête</h2><p>Prenez un verre d’eau, parlez-vous, serrez-vous. La suite peut attendre, ou ne pas venir.</p>' +
      '<button id="rep" autofocus>Reprendre</button><button id="finir" class="doux">Finir la partie</button><button id="son" class="lien">' + (S.muet ? 'Remettre le son' : 'Couper le son') + '</button><button id="quit" class="lien">Effacer la partie et quitter</button>';
    dlg.showModal();
    dlg.querySelector('#rep').onclick = function () { dlg.close(); };
    dlg.querySelector('#finir').onclick = function () { dlg.close(); fin(); };
    dlg.querySelector('#son').onclick = function (e) { S.muet = !S.muet; garder(); e.target.textContent = S.muet ? 'Remettre le son' : 'Couper le son'; };
    dlg.querySelector('#quit').onclick = function () { dlg.close(); accueil(); };
  }

  /* ---------- Fin : les surprises ---------- */
  function fin() {
    const a = S.piles[0].length, b = S.piles[1].length;
    S.carte = null;
    S.gagnants = !a && !b ? [] : a === b ? [0, 1] : [a > b ? 0 : 1];
    const g = S.gagnants, n = S.noms;
    ecran('fin', '<div class="centre"><h1>' + (!g.length ? 'Pas de surprise ce soir' : g.length === 2 ? 'Égalité parfaite' : 'Une surprise pour ' + esc(n[g[0]])) + '</h1>' +
      (g.length ? '<div class="compte">' + [0, 1].map(function (i) { return '<div><b>' + S.piles[i].length + '</b><span>' + esc(n[i]) + '</span></div>'; }).join('') + '</div>' : '') +
      '<p>' + (!g.length ? 'Aucune n’est sortie de la pochette. Ce sera pour la prochaine fois, à moins que la soirée ne soit pas finie.' :
        g.length === 2 ? 'Chacun va offrir une surprise à l’autre, dans les semaines à venir.' : esc(n[1 - g[0]]) + ' va choisir en secret ce qui t’attend dans les semaines à venir.') + '</p></div>' +
      '<div class="bas">' + (g.length ? '<button id="go">Piocher la surprise</button>' : '') + '<button id="re" class="' + (g.length ? 'lien' : '') + '">Rejouer</button><button id="quit" class="lien">Effacer la partie et quitter</button></div>', S.reglages.cap);
    garder();
    clic('#go', function () { offrir(0); }); clic('#re', soiree); clic('#quit', accueil);
  }

  function offrir(k) {
    if (k >= S.gagnants.length) { merci(); return; }
    const pour = S.gagnants[k], par = 1 - pour;
    passer(par, function () { tirage(k, pour, par); }, 'Tu vas piocher dans la pile ' + de(S.noms[pour]) + '. Garde l’écran pour toi : c’est une surprise.');
  }

  function tirage(k, pour, par) {
    const pile = melange(S.piles[pour].slice()), nb = Math.min(2, pile.length), pris = [];
    ecran('tirage', '<h1>' + (nb === 2 ? 'Pioche deux surprises' : 'Pioche la surprise') + '</h1><p id="aide">Touche ' + (nb === 2 ? 'deux pochettes au hasard.' : 'la pochette.') + '</p><div class="eventail">' + pile.map(function (id, i) {
      return '<button data-i="' + i + '" aria-label="Pochette ' + (i + 1) + '">' + Dessins.flamme() + '</button>';
    }).join('') + '</div>', S.reglages.cap);
    clic('[data-i]', function (b) {
      if (pris.length === nb || pris.includes(+b.dataset.i)) return;
      pris.push(+b.dataset.i); b.classList.add('pris'); b.disabled = true; vibre(20);
      if (pris.length === nb) setTimeout(function () { if (b.isConnected) choisir(k, pour, par, pris.map(function (i) { return pile[i]; })); }, calme() ? 0 : 450);
    });
  }

  function choisir(k, pour, par, ids) {
    const deux = ids.length === 2;
    ecran('choisir', '<h1>' + (deux ? 'Laquelle <span style="white-space:nowrap">vas-tu</span> offrir ?' : 'Voici ta mission') + '</h1><p>À offrir à ' + esc(S.noms[pour]) + ' dans les semaines à venir, si l’envie est là pour vous deux.</p><div class="liste">' + ids.map(function (id) {
      const c = carte(id);
      return '<label class="papier" style="--c:var(--c' + c.niveau + ')"><input type="radio" name="s" value="' + id + '"' + (deux ? '' : ' checked') + '><h2>' + esc(c.titre) + '</h2><p>' + esc(c.texte) + '</p></label>';
    }).join('') + '</div><label class="case"><input type="checkbox" id="garde"> Garder un pense-bête sur ce téléphone</label><div class="bas"><button id="ok"' + (deux ? ' disabled' : '') + '>C’est promis</button></div>', S.reglages.cap);
    app.querySelectorAll('[name=s]').forEach(function (r) { r.onchange = function () { $('#ok').disabled = false; }; });
    clic('#ok', function () {
      if ($('#garde').checked) ecrire(localStorage, BONS, (lire(localStorage, BONS) || []).concat({ par: S.noms[par], pour: S.noms[pour], id: $('[name=s]:checked').value }));
      offrir(k + 1);
    });
  }

  function merci() {
    ecran('fin', '<div class="centre">' + Dessins.embleme + '<h1>C’est promis</h1><p>' + (S.gagnants.length === 2 ? 'Deux surprises se préparent.' : 'Une surprise attend ' + esc(S.noms[S.gagnants[0]]) + '. Patience.') + ' La partie est finie, la soirée pas forcément.</p></div>' +
      '<div class="bas"><button id="re">Rejouer</button><button id="quit" class="doux">Effacer la partie et quitter</button></div>', S.reglages.cap);
    S.piles = [[], []]; garder();
    clic('#re', soiree); clic('#quit', accueil);
  }

  /* ---------- Démarrage ---------- */
  fetch('data/cartes.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
    D = d;
    const p = lire(sessionStorage, CLE);
    if (!lire(sessionStorage, 'apf.majeur')) seuil();
    else if (p && p.pret && p.ecran === 'jeu') { S = p; tour(); }
    else if (p && p.pret && p.ecran === 'fin') { S = p; fin(); }
    else accueil();
  }).catch(function (e) {
    console.error(e);
    app.innerHTML = '<div class="centre"><h1>Les cartes ne se chargent pas</h1><p>Vérifie la connexion, puis recharge la page.</p></div>';
  });
})();
