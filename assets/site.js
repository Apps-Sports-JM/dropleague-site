/* =============================================================================
   site.js · Drop League · le menu du site (le seul script du site)
   -----------------------------------------------------------------------------
   Les liens d'ancre du menu défilent même quand l'adresse porte déjà l'ancre,
   et rendent le focus à la cible.
   Ce qu'il fait, et rien d'autre (aucun suivi, aucun stockage, aucun appel réseau) :
   1. il construit le menu plein écran (2 onglets « Le jeu » / « L'appli ») juste
      après l'en-tête, à partir de l'arborescence ci-dessous : une seule source
      pour les 26 pages ;
   2. il fait du lien « Menu » (qui mène au pied de page sans script) un bouton
      qui ouvre ce menu : dialogue modal, onglets au clavier (← → Début Fin),
      Échap, focus gardé dans le menu puis rendu à « Menu », page dessous figée ;
   3. il pose aria-current="page" sur les liens du menu, du pied et des
      pastilles qui visent la page en cours (adresses à dossier, voir adresse()).
   L'onglet ouvert par défaut se lit dans <body data-onglet="jeu|appli">.
   FAQ, « Lire plus », pastilles, sommaire et formulaire marchent sans script.
   ============================================================================= */
(function () {
  'use strict';
  var doc = document;
  var racine = doc.documentElement;
  var corps = doc.body;
  var entete = doc.querySelector('.entete');
  var ouvrir = entete && entete.querySelector('.ouvrir');
  // La page en cours, sous la forme des liens du site : « / », « /competitions/top-14/ ».
  // index.html et l'absence de barre finale sont ramenés à cette forme ; la 404 (servie à toute adresse inconnue) ne vise rien.
  function adresse(chemin) {
    var c = String(chemin || '').split('#')[0].split('?')[0];
    try { c = decodeURIComponent(c); } catch (e) { /* adresse mal formée : gardée telle quelle */ }
    c = c.toLowerCase().replace(/\/index\.html?$/, '/');
    if (c.charAt(0) === '/' && !/\/$|\.[a-z0-9]+$/.test(c)) c += '/';
    return c;
  }
  var ici = adresse(location.pathname);

  /* ---- 3. La page en cours dans le pied et les pastilles ---- */
  function marquerPageEnCours(zone) {
    var liens = zone.querySelectorAll('a[href]');
    for (var i = 0; i < liens.length; i++) {
      var href = liens[i].getAttribute('href') || '';
      if (href.indexOf('#') < 0 && adresse(href) === ici && !liens[i].hasAttribute('aria-current')) liens[i].setAttribute('aria-current', 'page');
    }
  }
  var zones = doc.querySelectorAll('.pied, .pastilles');
  for (var z = 0; z < zones.length; z++) marquerPageEnCours(zones[z]);

  if (!entete || !ouvrir) return;

  /* ---- L'arborescence du menu ---- */
  var APPLE = 'https://apps.apple.com/fr/app/drop-league/id6814801571';
  var GOOGLE = 'https://play.google.com/store/apps/details?id=com.dropleague.app';
  var ARBO = {
    jeu: {
      nom: 'Le jeu', sous: 'Ta ligue, tes compétitions',
      grands: [['Règles du jeu', '/regles/'], ['Entre amis', '/pronostics-rugby-entre-amis/'], ['Au bureau, au club', '/concours-pronostics-rugby/'], ['La Bagarre Générale', '/la-bagarre-generale/']],
      titre: 'Les compétitions', toutVoir: '/competitions/', toutVoirNom: 'Toutes les compétitions',
      liste: [['Top 14', '/competitions/top-14/'], ['Pro D2', '/competitions/pro-d2/'], ['Champions Cup', '/competitions/champions-cup/'], ['Challenge Cup', '/competitions/challenge-cup/'], ['6 Nations', '/competitions/6-nations/'], ['Nations Championship', '/competitions/nations-championship/'], ['Coupe du monde', '/competitions/coupe-du-monde/']],
      second: [['Gestes techniques', '/regles/gestes-techniques/'], ['Le classement', '/la-bagarre-generale/#classement']],
      photo: 'bande', position: '62% 45%'
    },
    appli: {
      nom: 'L’appli', sous: 'iPhone et Android',
      grands: [['Sur iPhone', APPLE, 1], ['Sur Android', GOOGLE, 1], ['La Loge', '/la-loge/'], ['L’appli en détail', '/application-pronostics-rugby/']],
      titre: 'L’aide',
      liste: [['Questions fréquentes', '/questions/'], ['Nous écrire', '/support/'], ['La Charte', '/charte/'], ['Confidentialité', '/privacy/'], ['Choix publicitaires', '/publicite/'], ['Supprimer mon compte', '/delete-account/']],
      second: [['À propos', '/a-propos/'], ['Presse', '/presse/']],
      photo: 'appli', position: '41% 50%'
    }
  };
  var FLECHE = '<svg class="fl" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5"/></svg>';
  var CHEVRON = '<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
  var CROIX = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

  function echapper(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function lien(texte, href, externe, contenu) {
    var cible = externe ? ' target="_blank" rel="noopener"' : '';
    return '<a href="' + echapper(href) + '"' + cible + '>' + (contenu || echapper(texte)) + '</a>';
  }
  function panneau(cle) {
    var p = ARBO[cle];
    var h = '<div class="menu-corps" role="tabpanel" id="panneau-' + cle + '" aria-labelledby="onglet-' + cle + '"' + (cle === 'jeu' ? '' : ' hidden') + '>';
    h += '<ul class="grands">';
    p.grands.forEach(function (g) { h += '<li>' + lien(g[0], g[1], g[2], echapper(g[0]) + FLECHE) + '</li>'; });
    h += '</ul><div class="colonne"><p class="titre-col"><span>' + echapper(p.titre) + '</span>';
    if (p.toutVoir) h += '<a class="tout-voir" href="' + p.toutVoir + '">Tout voir<span class="cache"> : ' + echapper(p.toutVoirNom.toLowerCase()) + '</span></a>';
    h += '</p><ul class="principale">';
    p.liste.forEach(function (l) { h += '<li>' + lien(l[0], l[1], false, echapper(l[0]) + (l[2] ? ' <span class="bientot">' + l[2] + '</span>' : '')) + '</li>'; });
    h += '</ul><hr><ul class="second">';
    p.second.forEach(function (l) { h += '<li>' + lien(l[0], l[1]) + '</li>'; });
    h += '</ul></div>';
    h += '<figure class="menu-photo"><picture><source type="image/webp" srcset="/photos/' + p.photo + '-800.webp 800w, /photos/' + p.photo + '-1600.webp 1600w" sizes="34vw">' +
      '<img src="/photos/' + p.photo + '-1600.jpg" alt="" width="1600" height="900" loading="lazy" decoding="async" style="object-position:' + p.position + '"></picture></figure>';
    return h + '</div>';
  }
  function construire() {
    var m = doc.createElement('div');
    m.className = 'menu';
    m.id = 'menu';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', 'Menu du site');
    m.hidden = true;
    var onglets = '';
    ['jeu', 'appli'].forEach(function (cle, i) {
      onglets += '<button class="onglet" type="button" role="tab" id="onglet-' + cle + '" aria-controls="panneau-' + cle + '" aria-selected="' + (i ? 'false' : 'true') + '"' + (i ? ' tabindex="-1"' : '') + ' data-onglet="' + cle + '">' +
        '<span class="nom">' + ARBO[cle].nom + '</span><small>' + ARBO[cle].sous + '</small>' + CHEVRON + '</button>';
    });
    m.innerHTML =
      '<div class="menu-barre" aria-hidden="true"></div>' +
      '<div class="menu-haut"><span class="explorer">Explorer</span>' +
        '<a class="marque" href="/" aria-label="Drop League, accueil"><img src="/icon-256.png" alt="" width="34" height="34"><b>Drop League</b></a>' +
        '<button class="fermer" type="button" aria-label="Fermer le menu">' + CROIX + '<span>Fermer</span></button></div>' +
      '<div class="onglets" role="tablist" aria-label="Rubriques du site">' + onglets + '</div>' +
      panneau('jeu') + panneau('appli') +
      '<div class="menu-pied"><div class="badges">' +
        '<a class="badge badge-apple" href="' + APPLE + '" target="_blank" rel="noopener"><img src="/badges/app-store-fr.svg" alt="Télécharger dans l’App Store" width="139" height="44"></a>' +
        '<a class="badge badge-google" href="' + GOOGLE + '" target="_blank" rel="noopener"><img src="/badges/google-play-fr.png" alt="Disponible sur Google Play" width="150" height="58"></a>' +
      '</div></div>';
    var barre = doc.querySelector('.barre-haut');
    if (barre) {
      var copie = barre.cloneNode(true);
      copie.removeAttribute('id');
      m.querySelector('.menu-barre').appendChild(copie);
    }
    return m;
  }

  var menu = construire();
  entete.insertAdjacentElement('afterend', menu);
  marquerPageEnCours(menu);
  var fermer = menu.querySelector('.fermer');
  var onglets = Array.prototype.slice.call(menu.querySelectorAll('.onglet'));
  var defaut = corps.getAttribute('data-onglet') === 'appli' ? 'appli' : 'jeu';
  var reduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var memoY = 0;
  var dehors = [];

  /* Le lien « Menu » devient un bouton */
  ouvrir.setAttribute('role', 'button');
  ouvrir.setAttribute('aria-controls', 'menu');
  ouvrir.setAttribute('aria-expanded', 'false');
  ouvrir.setAttribute('aria-haspopup', 'dialog');
  if (!ouvrir.getAttribute('aria-label')) ouvrir.setAttribute('aria-label', 'Ouvrir le menu');

  function choisir(cle, avecFocus) {
    onglets.forEach(function (o) {
      var oui = o.getAttribute('data-onglet') === cle;
      o.setAttribute('aria-selected', oui ? 'true' : 'false');
      o.tabIndex = oui ? 0 : -1;
      doc.getElementById(o.getAttribute('aria-controls')).hidden = !oui;
      if (oui && avecFocus) o.focus();
    });
  }

  function focusables() {
    return Array.prototype.filter.call(menu.querySelectorAll('a[href], button:not([disabled])'), function (e) {
      return e.tabIndex >= 0 && e.getClientRects().length > 0 && !e.closest('[hidden]');
    });
  }

  function ouvrirMenu() {
    if (!menu.hidden) return;
    var haut = Math.max(0, Math.round(entete.getBoundingClientRect().top));
    menu.style.setProperty('--menu-decalage', haut + 'px');
    choisir(defaut, false);
    memoY = window.pageYOffset || racine.scrollTop || 0;
    // Largeur de la gouttière des barres de défilement classiques (0 quand elles sont en surimpression) : voir .barre-classique dans site.css
    var barre = window.innerWidth - racine.clientWidth;
    menu.hidden = false;
    menu.scrollTop = 0;
    ouvrir.setAttribute('aria-expanded', 'true');
    if (barre > 0) {
      racine.style.setProperty('--barre', barre + 'px');
      racine.classList.add('barre-classique');
    }
    racine.classList.add('menu-ouvert');
    corps.style.top = (-memoY) + 'px';
    dehors = Array.prototype.filter.call(corps.children, function (e) { return e !== menu && e.tagName !== 'SCRIPT'; });
    dehors.forEach(function (e) { e.setAttribute('inert', ''); });
    if (!reduit.matches) {
      menu.classList.remove('ouvre');
      void menu.offsetWidth;
      menu.classList.add('ouvre');
    }
    var choisi = menu.querySelector('.onglet[aria-selected="true"]');
    if (choisi) choisi.focus({ preventScroll: true });
  }

  function fermerMenu(rendreFocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    menu.classList.remove('ouvre');
    ouvrir.setAttribute('aria-expanded', 'false');
    dehors.forEach(function (e) { e.removeAttribute('inert'); });
    dehors = [];
    racine.classList.remove('menu-ouvert');
    racine.classList.remove('barre-classique');
    racine.style.removeProperty('--barre');
    corps.style.top = '';
    var avant = racine.style.scrollBehavior;
    racine.style.scrollBehavior = 'auto';
    window.scrollTo(0, memoY);
    racine.style.scrollBehavior = avant;
    // preventScroll : l'en-tête est collant, sans cela le navigateur remonterait la page pour « montrer » le bouton
    if (rendreFocus !== false) ouvrir.focus({ preventScroll: true });
  }

  ouvrir.addEventListener('click', function (e) { e.preventDefault(); ouvrirMenu(); });
  ouvrir.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); ouvrirMenu(); }
  });
  fermer.addEventListener('click', function () { fermerMenu(); });
  menu.addEventListener('animationend', function () { menu.classList.remove('ouvre'); });

  /* Onglets : clic, flèches, Début, Fin */
  onglets.forEach(function (o, i) {
    o.addEventListener('click', function () { choisir(o.getAttribute('data-onglet'), true); });
    o.addEventListener('keydown', function (e) {
      var cible = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') cible = onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length];
      else if (e.key === 'Home') cible = onglets[0];
      else if (e.key === 'End') cible = onglets[onglets.length - 1];
      if (cible) { e.preventDefault(); choisir(cible.getAttribute('data-onglet'), true); }
    });
  });

  /* Échap ferme ; Tab et Maj+Tab tournent dans le menu */
  doc.addEventListener('keydown', function (e) {
    if (menu.hidden) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); fermerMenu(); return; }
    if (e.key !== 'Tab') return;
    var liste = focusables();
    if (!liste.length) return;
    var premier = liste[0], dernier = liste[liste.length - 1];
    if (!menu.contains(doc.activeElement)) { e.preventDefault(); (e.shiftKey ? dernier : premier).focus(); }
    else if (e.shiftKey && doc.activeElement === premier) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && doc.activeElement === dernier) { e.preventDefault(); premier.focus(); }
  });

  /* Un lien du menu vers une ancre de la page en cours : on ferme, puis on y va */
  menu.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    var diese = href.indexOf('#');
    if (diese < 0) return;
    var page = href.slice(0, diese);
    if (page && adresse(page) !== ici) return;
    e.preventDefault();
    fermerMenu(false);
    // location.hash = même valeur ne fait rien : on défile soi-même, puis on rend le focus à la cible.
    // scrollIntoView respecte le scroll-padding-top de html et le scroll-margin de la cible.
    var id = href.slice(diese + 1);
    var cible = id ? doc.getElementById(id) : null;
    if (location.hash !== '#' + id && window.history && history.pushState) history.pushState(null, '', '#' + id);
    else if (location.hash !== '#' + id) location.hash = '#' + id;
    if (cible) {
      cible.scrollIntoView({ block: 'start' });
      if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1');
      cible.focus({ preventScroll: true });
    }
  });

  /* Retour arrière (cache du navigateur) : la page revient menu fermé */
  window.addEventListener('pageshow', function (e) { if (e.persisted) fermerMenu(false); });
})();
