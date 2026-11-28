// Remplit le classement de La Bagarre Générale dans le dossier publié (par défaut _site/) :
//  - la section #classement de /la-bagarre-generale/ (la-bagarre-generale/index.html, copiée du dépôt dans le dossier publié) ;
//  - la page /la-bagarre-generale/classement/ (ancienne adresse, liée de l'extérieur), fabriquée depuis classement-gabarit.html.
// Lancé par .github/workflows/publication.yml : à chaque publication du site et à chaque passage planifié.
// Lit la fonction publique classement_public_bagarre (migration 0048) avec la clé publique de l'app :
// rang, nom affiché (déjà masqué par la base), points, nombre de pronos ; 50 lignes au plus.
// Les pages restent du HTML statique : aucun script, aucun appel à Supabase depuis le navigateur des visiteurs.
// Les pages remplies ne sont JAMAIS commitées (l'historique public garderait d'anciens pseudos) : elles n'existent que dans le site publié.
// Dans le dépôt, les deux sources portent chacune une fois les marqueurs <!--DL-EMPREINTE-->, <!--DL-NB-->, <!--DL-PODIUM-->,
// <!--DL-TABLEAU-->, et un repli <!--DL-REPLI-->…<!--/DL-REPLI--> qui reste visible tant que rien n'est rempli.
// Aucune date ni heure n'est écrite : à données égales, les pages sont identiques à l'octet près.
// L'empreinte couvre les données, le gabarit et la source de la page La Bagarre Générale. Si les deux pages en ligne portent déjà
// cette empreinte, on écrit « change=false » dans $GITHUB_OUTPUT : la tâche planifiée ne republie alors rien.
// Si la base n'a pas répondu : node _outils/classement.cjs --sortie _site --reprise pose le classement des pages en ligne
// (section #classement et empreinte) dans les deux pages du dépôt ; sans classement en ligne, elles gardent leur repli.
// Essai hors ligne : node _outils/classement.cjs --essai donnees.json --sortie dossier [--en-ligne http://127.0.0.1:4501]
// (sans --en-ligne, l'essai ne relit aucune page en ligne et écrit change=true). --sortie ne vise jamais le dépôt lui-même.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const arg = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : null; };
const SORTIE = path.resolve(arg('--sortie') || path.join(__dirname, '..', '_site'));
const GABARIT = path.join(__dirname, 'classement-gabarit.html');
const PAGE_BAGARRE = path.join(SORTIE, 'la-bagarre-generale', 'index.html');
const PAGE_CLASSEMENT = path.join(SORTIE, 'la-bagarre-generale', 'classement', 'index.html');
const EN_LIGNE = (arg('--en-ligne') || 'https://dropleague.app').replace(/\/$/, '');
const ADRESSES = { bagarre: EN_LIGNE + '/la-bagarre-generale/', classement: EN_LIGNE + '/la-bagarre-generale/classement/' };

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Règle de vocabulaire du site : un pseudo qui contient un mot banni n'est pas publié (la base masque déjà le reste).
const BANNI = /pari|mise|miser|gain|cote|jackpot|argent|gratuit|cagnotte|jeton|placer|remplac|deplac|emplacement/i;
const sansAccents = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');
const ANONYME = 'Joueur anonyme';
const nomPublic = (n) => (!n || BANNI.test(sansAccents(String(n)).replace(/Stade Fran.ais Paris/gi, '').replace(/Argentin[ae]?s?/gi, '')) ? ANONYME : String(n));
const pts = (n) => `${n} point${n > 1 ? 's' : ''}`;
const place = (r) => (r === 1 ? '1er' : r + 'e');
// Insertion littérale : jamais de motif spécial ($&, $', $`) tiré d'un pseudo.
const poser = (texte, marqueur, valeur) => { const morceaux = texte.split(marqueur); if (morceaux.length !== 2) throw new Error('marqueur ' + marqueur + ' absent ou en double'); return morceaux.join(valeur); };
const REPLI = /<!--DL-REPLI-->[\s\S]*?<!--\/DL-REPLI-->/g;
const SECTION = /<section id="classement"[\s\S]*?<\/section>/;
const META = /<meta name="dl-empreinte" content="[0-9a-f]+">/;
const sortieGitHub = (cle, valeur) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${cle}=${valeur}\n`); };
// Un serveur qui accepte la connexion sans répondre ferait attendre fetch 5 minutes : 20 secondes au plus par appel.
const DELAI = 20000;

async function lireClassement() {
  const essai = arg('--essai');
  if (essai) return JSON.parse(fs.readFileSync(essai, 'utf8'));
  const url = process.env.SUPABASE_URL, cle = process.env.SUPABASE_ANON_KEY;
  if (!url || !cle) throw new Error('SUPABASE_URL ou SUPABASE_ANON_KEY manquant');
  const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/classement_public_bagarre`, {
    method: 'POST', headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_limite: 50 }),
    signal: AbortSignal.timeout(DELAI),
  });
  if (!r.ok) throw new Error(`Supabase a répondu ${r.status}`);
  const donnees = await r.json();
  if (!Array.isArray(donnees)) throw new Error('réponse inattendue de Supabase');
  return donnees;
}

async function lirePage(url) {
  try { const r = await fetch(url, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(DELAI) }); return r.ok ? await r.text() : null; } catch { return null; }
}

// Le HTML du classement, le même que celui de la refonte validée (classes podium, tableau--classement…).
function morceaux(lignes) {
  const n = lignes.length;
  const nb = n ? `${n} joueur${n > 1 ? 's' : ''} classé${n > 1 ? 's' : ''} · mis à jour plusieurs fois par jour` : 'Le classement s’affiche dès les premiers points comptés.';
  const marche = (l, i) => `      <li class="carte${i === 0 ? ' ton-orange' : i === 1 ? ' ton-vert' : ''}"><div class="carte-haut"><span class="puce"><b>${l.rang}</b><small>${place(l.rang)}</small></span><span class="surtitre">Le podium</span></div><h3${l.nom === ANONYME ? ' class="anonyme"' : ''}>${esc(l.nom)}</h3><span class="ligne">${pts(l.points)}</span></li>\n`;
  const podium = n ? `<ol class="podium" aria-label="Le podium">\n${lignes.slice(0, 3).map(marche).join('')}    </ol>` : '';
  const reste = lignes.slice(3);
  const premier = reste.length ? reste[0].rang : 0, dernier = reste.length ? reste[reste.length - 1].rang : 0;
  const legende = premier === dernier ? `Le joueur classé à la ${premier}e place` : `Les joueurs classés de la ${premier}e à la ${dernier}e place`;
  const tableau = reste.length ? `<div class="tableau tableau--classement"><table>
      <caption class="cache">${legende}</caption>
      <thead><tr><th scope="col">Rang</th><th scope="col">Joueur</th><th scope="col" class="nombre">Points</th><th scope="col" class="nombre">Pronos</th></tr></thead>
      <tbody>
${reste.map((l) => `        <tr><td class="rang">${l.rang}</td><td class="joueur${l.nom === ANONYME ? ' anonyme' : ''}">${esc(l.nom)}</td><td class="nombre">${l.points}</td><td class="nombre">${l.nb}</td></tr>\n`).join('')}      </tbody>
    </table></div>` : '';
  return { nb, podium, tableau };
}

function remplir(source, empreinte, m) {
  const n = (source.match(REPLI) || []).length;
  if (n !== 1) throw new Error(`repli <!--DL-REPLI--> trouvé ${n} fois (1 attendu)`);
  let page = source.replace(REPLI, () => '');
  page = poser(page, '<!--DL-EMPREINTE-->', `<meta name="dl-empreinte" content="${empreinte}">`);
  page = poser(page, '<!--DL-NB-->', m.nb);
  page = poser(page, '<!--DL-PODIUM-->', m.podium);
  page = poser(page, '<!--DL-TABLEAU-->', m.tableau);
  return page;
}

function construire(donnees, gabarit, sourceBagarre) {
  const lignes = donnees.slice(0, 50).map((l) => ({ rang: Number(l.rang) | 0, nom: nomPublic(l.nom), points: Number(l.points) | 0, nb: Number(l.nb_pronos) | 0 }));
  const empreinte = crypto.createHash('sha256').update(JSON.stringify(lignes) + gabarit + sourceBagarre).digest('hex').slice(0, 16);
  const m = morceaux(lignes);
  return { lignes, empreinte, bagarre: remplir(sourceBagarre, empreinte, m), classement: remplir(gabarit, empreinte, m) };
}

// La base n'a pas répondu : on garde le classement en ligne, sans jamais reprendre une page en ligne telle quelle (elle
// pourrait être d'un ancien design, avec une date ou un ancien filtre des pseudos). La section #classement et l'empreinte
// sont prises sur la première des deux pages en ligne qui les porte, remplie ; elles sont posées dans la page La Bagarre
// Générale du dépôt et dans le gabarit. Sans classement en ligne, les deux pages sont écrites avec leur repli visible
// (l'adresse /la-bagarre-generale/classement/ du sitemap ne répond jamais 404) ; faute d'empreinte, le passage planifié
// suivant republie de lui-même.
function poserEnLigne(source, section, meta) {
  if (!SECTION.test(source)) throw new Error('section #classement absente');
  return poser(source.replace(SECTION, () => section), '<!--DL-EMPREINTE-->', meta);
}
async function reprendre() {
  let trouve = null;
  for (const url of [ADRESSES.bagarre, ADRESSES.classement]) {
    const page = await lirePage(url);
    const section = page && (page.match(SECTION) || [])[0];
    const meta = page && (page.match(META) || [])[0];
    if (section && meta && !section.includes('<!--DL-REPLI-->')) { trouve = { url, section, meta }; break; }
  }
  const sources = [[PAGE_BAGARRE, fs.readFileSync(PAGE_BAGARRE, 'utf8')], [PAGE_CLASSEMENT, fs.readFileSync(GABARIT, 'utf8')]];
  const pages = sources.map(([f, source]) => [f, trouve ? poserEnLigne(source, trouve.section, trouve.meta) : source]);
  fs.mkdirSync(path.dirname(PAGE_CLASSEMENT), { recursive: true });
  for (const [f, page] of pages) fs.writeFileSync(f, page);
  console.log(trouve ? `Classement en ligne repris dans les deux pages (lu sur ${trouve.url}).` : 'Pas de classement en ligne au format actuel : les deux pages gardent leur repli.');
}

async function principal() {
  // Les pages remplies ne vont jamais dans le dépôt : elles porteraient des pseudos dans un fichier suivi
  if (fs.existsSync(path.join(SORTIE, '.git')) || SORTIE === path.resolve(__dirname, '..')) throw new Error('--sortie ne doit pas être le dépôt : les pseudos y seraient écrits');
  if (process.argv.includes('--reprise')) return reprendre();
  const donnees = await lireClassement();
  const gabarit = fs.readFileSync(GABARIT, 'utf8');
  const sourceBagarre = fs.readFileSync(PAGE_BAGARRE, 'utf8');
  const r = construire(donnees, gabarit, sourceBagarre);
  // Relecture des pages en ligne (jamais pendant un essai, sauf si --en-ligne est donné)
  let inchange = false;
  if (!arg('--essai') || arg('--en-ligne')) {
    const meta = `<meta name="dl-empreinte" content="${r.empreinte}">`;
    const a = await lirePage(ADRESSES.bagarre);
    const b = await lirePage(ADRESSES.classement);
    inchange = Boolean(a && b && a.includes(meta) && b.includes(meta));
  }
  fs.mkdirSync(path.dirname(PAGE_CLASSEMENT), { recursive: true });
  fs.writeFileSync(PAGE_BAGARRE, r.bagarre);
  fs.writeFileSync(PAGE_CLASSEMENT, r.classement);
  sortieGitHub('change', inchange ? 'false' : 'true');
  console.log(inchange ? `Classement inchangé depuis les pages en ligne (empreinte ${r.empreinte}).` : `Classement écrit : ${r.lignes.length} joueurs, empreinte ${r.empreinte}.`);
}

if (require.main === module) principal().catch((e) => { console.error(e.message); process.exitCode = 1; });
module.exports = { construire, morceaux, nomPublic };
