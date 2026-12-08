#!/usr/bin/env node
// audit-favoris-modeles (8 déc., ext. 5.582.0 `modelestirage`) — SES MODÈLES DE MESSAGES AUX FAVORIS.
// Julien (8 déc.) : « je veux que les messages soient mieux personnalisables » — plusieurs modèles, un tiré au hasard à chaque
// envoi, jamais le même deux fois de suite ; des boutons qui insèrent une variable au curseur ; un aperçu vrai.
// Ce contrôle EXÉCUTE la vraie règle du tirage telle qu'elle est DANS background.js (le fichier livré : <favoris-perso-regle>,
// <reglages-auto-ligne>, <message-sur-regle>), envoi après envoi, en notant la version partie comme le moteur
// (`noterChoixFavori` → `noterVersionCle` → `versionCleDerniere`) :
//  T1. 3 modèles, 1000 envois (acheteurs différents, pseudo lu) : les 3 partent, jamais deux fois de suite le même ;
//  T2. 3 modèles, 1000 envois SANS pseudo (la page de la demande ne le dit jamais : chemin « neutre ») : idem ;
//  T3. 3 modèles avec {marque} et une marque inconnue (chemin neutre) : idem, et le pseudo lu RESTE (seul le manque part) ;
//  T4. ses textes d'avant (message + 2 variantes, aucun modèle écrit) : idem — son texte actuel est le modèle n° 1 ;
//  T5. 1 seul modèle : 1000 envois, il part à chaque fois (jamais rien) ;
//  T6. le moteur est câblé : `choixMessageFavori` passe la dernière version (compte, acheteur), `noterChoixFavori` note la clé partie ;
//  T7. la règle de l'app (src/favorisModeles.js) : migration À LA LECTURE (ses textes d'avant = modèles 1, 2… ids a1…, rien perdu),
//      insertion au curseur, aperçu par la chaîne de l'envoi (valeur manquante : comme à l'envoi, jamais inventée), l'écriture
//      garde « lot », règles, réserve et le message lot d'avant (`lotAvant`), refuse un modèle qui ferait refuser le compte ;
//  T8. l'écran : les 7 puces (pseudo, article, taille, marque, prix, remise, prix de l'offre) avec les VARIABLES du moteur.
// --prouve : chaque règle affaiblie (mutation dans une copie) ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const F_MOD = path.join(R, 'src/favorisModeles.js');
const F_ECRAN = path.join(R, 'src/favorisPilote/ModelesFavoris.jsx');
const bloc = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); return i < 0 || j < 0 ? null : t.slice(i, j + b.length); };
const fonction = (t, nom) => { const i = t.search(new RegExp(`(?:async )?function ${nom}\\(`)); if (i < 0) return ''; let p = t.indexOf('{', t.indexOf(')', i)), n = 0, j = p; for (; j < t.length; j++) { if (t[j] === '{') n++; else if (t[j] === '}') { n--; if (!n) break; } } return t.slice(i, j + 1); };

function charger(BG) {
  const b = bloc(BG, '// <favoris-perso-regle>', '// </favoris-perso-regle>'), r = bloc(BG, '// <reglages-auto-ligne>', '// </reglages-auto-ligne>'), m = bloc(BG, '// <message-sur-regle>', '// </message-sur-regle>');
  if (!b || !r || !m) throw new Error('bloc absent de background.js');
  const ctx = { Intl, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, isFinite };
  vm.runInNewContext(r + '\n' + m + '\n' + b + '\n;globalThis.__f = { choisirMessageFavori, texteSurVinted };', ctx);
  return ctx.__f;
}
// Un hasard rejouable (le même à chaque passage : un rouge se rejoue).
const graine = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// N envois de suite, la version notée comme le moteur la note (compte + acheteur).
function serie(F, { reglage, ancien, fav, offre, n = 1000, memeAcheteur = false }) {
  const sur = (t) => F.texteSurVinted(t).ok, h = graine(7);
  const note = {}; const cles = []; let rien = 0, deuxFois = 0;
  for (let i = 0; i < n; i++) {
    const acheteur = memeAcheteur ? 'a1' : 'a' + i;
    const derniere = { compte: note.compte || null, acheteur: note[acheteur] || null };
    const r = F.choisirMessageFavori({ reglage, ancien, fav, offre, ctx: { heure: 10, jour: 2 }, sur, hasard: h, derniere });
    if (!r.ok) { rien++; continue; }
    const k = r.version.cle;
    if (cles.length && cles[cles.length - 1] === k) deuxFois++;
    cles.push(k); note.compte = k; note[acheteur] = k;
  }
  return { cles, rien, deuxFois, utilises: new Set(cles), textes: null };
}

async function verifier(BG, MOD_SRC, ECRAN) {
  const fautes = []; const dit = (ok, f) => { if (!ok) fautes.push(f); };
  let F; try { F = charger(BG); } catch (e) { return ['le bloc ne s’exécute pas : ' + e.message]; }
  const trois = { un: [{ id: 'u1', texte: 'Bonjour {pseudo}, ton {article} te plaît ?' }, { id: 'u2', texte: 'Salut {pseudo} ! Je peux te faire un prix sur {article}.' }, { id: 'u3', texte: 'Hello {pseudo}, il est toujours dispo.' }] };
  const fav = { pseudo: 'marie_75', article: 'Nike Air Max 90 42', prix: 60, marque: 'Nike', taille: '42' };
  const juger = (nom, s, attendus) => {
    dit(s.rien === 0, `${nom} : ${s.rien} envoi(s) sans message sur 1000`);
    dit(attendus.every((k) => s.utilises.has(k)), `${nom} : modèles jamais tirés (${attendus.filter((k) => !s.utilises.has(k)).join(', ')})`);
    dit(s.deuxFois === 0, `${nom} : ${s.deuxFois} fois le même modèle deux envois de suite`);
  };
  juger('T1 pseudo lu', serie(F, { reglage: trois, fav }), ['u1', 'u2', 'u3']);
  for (const p of ['marie_75', '']) { const r = F.choisirMessageFavori({ reglage: trois, fav: Object.assign({}, fav, { pseudo: p }), sur: (t) => F.texteSurVinted(t).ok, hasard: () => 0, ctx: {}, derniere: { acheteur: 'u1', compte: 'u2' } });
    dit(r.ok && r.version.cle === 'u3', `T1c ni la dernière de CET acheteur ni celle du compte (pseudo ${p ? 'lu' : 'pas su'}) : ${r.version && r.version.cle}`); }
  juger('T2 sans pseudo (neutre)', serie(F, { reglage: trois, fav: Object.assign({}, fav, { pseudo: '' }) }), ['u1', 'u2', 'u3']);
  const marques = { un: [{ id: 'm1', texte: 'Bonjour {pseudo}, ta {marque} te plaît ?' }, { id: 'm2', texte: 'Salut {pseudo}, la {marque} est dispo.' }, { id: 'm3', texte: 'Hello {pseudo}, ta {marque} est encore là.' }] };
  juger('T3 marque inconnue (neutre)', serie(F, { reglage: marques, fav: Object.assign({}, fav, { marque: '' }) }), ['m1', 'm2', 'm3']);
  { const r = F.choisirMessageFavori({ reglage: { un: [marques.un[0]] }, fav: Object.assign({}, fav, { marque: '' }), sur: (t) => F.texteSurVinted(t).ok, hasard: () => 0, ctx: {} });
    dit(r.ok && /\{pseudo\}/.test(r.version.texte) && !/\{marque\}/.test(r.version.texte), 'T3 une marque inconnue retire aussi le pseudo pourtant lu : ' + JSON.stringify(r.version && r.version.texte)); }
  juger('T4 textes d’avant', serie(F, { reglage: null, ancien: { message: 'Bonjour {pseudo} !', variantes: ['Salut {pseudo}, toujours dispo.', 'Hello, je te fais un prix ?'] }, fav }), ['a1', 'a2', 'a3']);
  juger('T2b même acheteur, sans pseudo', serie(F, { reglage: trois, fav: Object.assign({}, fav, { pseudo: '' }), memeAcheteur: true }), ['u1', 'u2', 'u3']);
  { const s = serie(F, { reglage: { un: [{ id: 'u1', texte: 'Bonjour {pseudo} !' }] }, fav });
    dit(s.rien === 0 && s.utilises.size === 1 && s.utilises.has('u1'), `T5 un seul modèle : ${s.rien} envoi(s) sans message, modèles ${[...s.utilises].join(',')}`); }
  { const s = serie(F, { reglage: null, ancien: { message: 'Bonjour {pseudo} !', variantes: [] }, fav });
    dit(s.rien === 0 && s.utilises.size === 1 && s.utilises.has('a1'), 'T5 son texte d’avant seul ne part plus à chaque envoi'); }

  // T6 — le câblage du moteur
  const choix = fonction(BG, 'choixMessageFavori'), noter = fonction(BG, 'noterChoixFavori'), lire = fonction(BG, 'versionCleDerniere');
  dit(/const derniere = await versionCleDerniere\(uid, body\.recipientId\)/.test(choix) && /choisirMessageFavori\(\{[^]*derniere \}\)/.test(choix), 'T6 `choixMessageFavori` ne passe plus la dernière version au tirage');
  dit(/noterVersionCle\(uid, body\.recipientId, version\.cle\)/.test(noter), 'T6 `noterChoixFavori` ne note plus la clé de la version partie');
  dit(/compte: m\[String\(uid\)\]/.test(lire) && /acheteur:/.test(lire), 'T6 `versionCleDerniere` ne relit plus la dernière du compte et de l’acheteur');
  dit(/function fpTirerVersion\(/.test(BG) && (BG.match(/fpTirerVersion\(possibles, d, tirer\)/g) || []).length === 2, 'T6 les deux chemins (normal, neutre) ne passent pas par le même tirage `fpTirerVersion`');

  // T7 — la règle de l'app (exécutée)
  let M; if (!MOD_SRC) { fautes.push('T7 src/favorisModeles.js absent (la règle de l’app)'); M = null; } else try { M = await import('data:text/javascript;base64,' + Buffer.from(MOD_SRC.replace(/from '\.\//g, `from '${'file://' + path.join(R, 'src') + '/'}`)).toString('base64')); } catch (e) { fautes.push('T7 src/favorisModeles.js ne se charge pas : ' + e.message); M = null; }
  if (M) {
    const surApp = (t) => F.texteSurVinted(t).ok;
    let m = M.modelesInitiaux(null, { message: 'Mon texte de toujours {pseudo}', variantes: ['Deux', '  ', 'Trois'] });
    dit(m.source === 'ancien' && m.modeles.length === 3 && m.modeles[0].texte === 'Mon texte de toujours {pseudo}' && m.modeles[0].id === 'a1' && m.modeles[2].id === 'a4', 'T7 ses textes d’avant ne deviennent pas les modèles 1, 2… (ids a1…) : ' + JSON.stringify(m));
    m = M.modelesInitiaux({ un: [{ id: 'u9', texte: 'Écrit au panneau' }] }, { message: 'avant' });
    dit(m.source === 'perso' && m.modeles.length === 1 && m.modeles[0].id === 'u9', 'T7 ses modèles du panneau ne sont pas ceux montrés');
    let x = M.insererVariable('Bonjour, ton article', 7, 7, 'pseudo');
    dit(x.texte === 'Bonjour {pseudo}, ton article' && x.curseur === 16, 'T7 la variable n’est pas insérée au curseur : ' + JSON.stringify(x));
    x = M.insererVariable('Bonjour XX !', 8, 10, 'prix');
    dit(x.texte === 'Bonjour {prix} !', 'T7 la sélection n’est pas remplacée : ' + JSON.stringify(x));
    let a = M.apercuModele('Bonjour {pseudo}, {article} en {taille} à {prix_offre} ({remise})', { pseudo: 'marie_75', titre: 'Nike Air Max 90', prix: 60, taille: '42' }, { prix: 51 }, surApp);
    dit(a.ok && a.texte === 'Bonjour marie_75, Nike Air Max 90 en 42 à 51 € (15 %)', 'T7 l’aperçu ne rend pas la vraie substitution : ' + JSON.stringify(a));
    a = M.apercuModele('Bonjour {pseudo}, à {prix_offre} !', { pseudo: 'marie_75', titre: 'X', prix: 60 }, null, surApp);
    dit(!a.ok && a.raison === 'variable' && a.manque.includes('prix_offre'), 'T7 sans offre, {prix_offre} est inventé dans l’aperçu : ' + JSON.stringify(a));
    a = M.apercuModele('Bonjour {pseudo}, ta {marque} ?', { pseudo: '', titre: 'X', prix: 60 }, null, surApp);
    dit(a.ok && !/\{|undefined/.test(a.texte) && !/marie/.test(a.texte), 'T7 un pseudo ou une marque pas sus ne sont pas rendus comme à l’envoi : ' + JSON.stringify(a));
    const v = M.favMessagesAvecModeles({ un: [{ id: 'u1', texte: 'x' }], lot: [{ id: 'l1', texte: 'Lot' }], regles: [{ id: 'r1', heures: { de: 8, a: 12 }, textes: [{ id: 'v1', texte: 'Matin' }] }], reserve: [{ id: 'z1', texte: 'Vieux', g: 'un' }] }, [{ id: 'u1', texte: 'A' }, { id: 'm2', texte: 'B' }]);
    dit(v.un.length === 2 && v.lot.length === 1 && v.regles.length === 1 && v.reserve && v.reserve.length === 1 && !v.lotAvant, 'T7 l’écriture perd « lot », règles ou réserve : ' + JSON.stringify(v));
    const v2 = M.favMessagesAvecModeles(null, [{ id: 'a1', texte: 'A' }]);
    dit(v2.lotAvant === true && v2.un[0].id === 'a1', 'T7 une première écriture depuis l’app fait taire son message lot d’avant (`lotAvant`)');
    const L = F.choisirMessageFavori({ reglage: v2, ancien: { lot: 'Mon lot à moi' }, fav, lotPermis: true, sur: surApp, hasard: () => 0, ctx: {} });
    dit(L.ok && L.cas === 'lot' && L.version.texte === 'Mon lot à moi', 'T7 le moteur n’envoie plus son message lot d’avant après une écriture de l’app : ' + JSON.stringify(L.version));
    dit(M.verifierModeles([{ texte: 'Écris-moi sur whatsapp au 0612345678' }], surApp).ok === false, 'T7 un modèle qui ferait refuser le compte s’enregistre');
    dit(M.verifierModeles([{ texte: 'à {prix_offre}' }], surApp).code === 'sure', 'T7 aucun modèle sûr (sans {marque} {taille} {prix_offre} {remise}) s’enregistre');
    dit(M.verifierModeles([{ texte: 'A' }, { texte: 'B {pseudo}' }], surApp).ok === true, 'T7 deux modèles justes sont refusés');
    const c = M.copieAncienne([{ texte: 'Bonjour {prénom}' }, { texte: 'à {prix_offre}' }, { texte: 'Salut' }]);
    dit(c && c.message === 'Bonjour {pseudo}' && c.variantes.length === 1 && c.variantes[0] === 'Salut', 'T7 la copie « d’avant » n’est pas celle du panneau : ' + JSON.stringify(c));
    // (8 déc.) L'app n'écrit JAMAIS la ligne d'avant `vrm_favoris_reglages_{uid}` (audit-actions-app E1) : `rangerModelesFavoris`
    // exécuté sur une fausse base — seule `vrm_reglages_auto` est écrite.
    {
      const LIGNE_SRC = fs.readFileSync(path.join(R, 'src', 'favorisModelesLigne.js'), 'utf8');
      dit(!/sauverReglagesFavoris/.test(LIGNE_SRC.replace(/\/\/.*$/gm, '')), 'T7 src/favorisModelesLigne.js appelle encore sauverReglagesFavoris (l’app écrirait la ligne d’avant)');
      let LM = null; try { LM = await import('file://' + path.join(R, 'src', 'favorisModelesLigne.js')); } catch (e) { dit(false, 'T7 src/favorisModelesLigne.js ne se charge pas : ' + e.message); }
      if (LM) {
        const ecrits = [];
        const rep = (j, st = 200) => ({ ok: st < 300, status: st, json: async () => j });
        const fetcher = async (url, o = {}) => {
          const m = o.method || 'GET';
          if (m !== 'GET') { let ids = ''; try { const b = JSON.parse(o.body); ids = (Array.isArray(b) ? b : [b]).map((x) => x && x.id).filter(Boolean).join(','); } catch (_) {} ecrits.push(m + ' ' + url + ' ' + ids); return rep([{ id: 'vrm_reglages_auto' }]); }
          if (/vrm_favoris_reglages_/.test(url)) return rep([{ data: { version: 1, envoisActifs: false, message: 'Avant {pseudo}', pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 6, intervalleMaxMinutes: null, rythme: 'normal' } }]);
          return rep([]);
        };
        const r = await LM.rangerModelesFavoris({ base: 'https://x.supabase.co', headers: {}, owner: 'o1', ownerActuel: () => 'o1', uid: '111', local: null, fetcher }, [{ id: 'a1', texte: 'Salut {prénom}' }]);
        dit(r && r.ok === true, 'T7 « Enregistrer » ne range pas ses modèles : ' + JSON.stringify(r));
        dit(ecrits.length >= 1 && ecrits.every((e) => /vrm_reglages_auto/.test(e) && !/vrm_favoris_reglages_/.test(e)), 'T7 l’app écrit autre chose que `vrm_reglages_auto` (la ligne d’avant ?) : ' + JSON.stringify(ecrits));
      }
    }
    // T8 — les puces de l'écran : les 7 variables demandées, celles du moteur.
    const noms = M.VARIABLES_MODELE.map((x) => x[0]);
    dit(JSON.stringify(noms) === JSON.stringify(['pseudo', 'article', 'taille', 'marque', 'prix', 'remise', 'prix_offre']), 'T8 les puces ne sont pas les 7 demandées : ' + noms.join(','));
    for (const k of noms) { const r = F.choisirMessageFavori({ reglage: { un: [{ id: 'u', texte: 'A {' + k + '}' }] }, fav, offre: { prix: 51 }, sur: surApp, hasard: () => 0, ctx: {} }); dit(r.ok && !/[{}]/.test(r.version.texte.replace(/\{(pseudo|article|prix)\}/g, '')), `T8 la puce {${k}} n’est pas une variable du moteur`); }
  }
  dit(/VARIABLES_MODELE\.map/.test(ECRAN) && /insererVariable\(/.test(ECRAN) && /apercuModele\(/.test(ECRAN), 'T8 l’écran ne passe plus par la règle (puces, insertion, aperçu)');
  return fautes;
}

async function principal() {
  const BG = fs.readFileSync(F_BG, 'utf8'), MOD = fs.existsSync(F_MOD) ? fs.readFileSync(F_MOD, 'utf8') : '', EC = fs.existsSync(F_ECRAN) ? fs.readFileSync(F_ECRAN, 'utf8') : '';
  if (process.argv.includes('--prouve')) {
    const mutations = [
      ['tirage sans regarder la dernière', (b) => b.replace("for (const k of [d.acheteur, d.compte]) { if (k == null || k === '') continue; const c = cands.filter((v) => v.cle !== String(k)); if (c.length) cands = c; }", '')],
      ['neutre tire sans la dernière', (b) => b.replace("version: fpTirerVersion(possibles, d, tirer), possibles: possibles.length, neutre: true", "version: possibles[Math.min(possibles.length - 1, Math.floor(Number(tirer()) * possibles.length))], possibles: possibles.length, neutre: true")],
      ['seul le compte (pas l’acheteur)', (b) => b.replace('for (const k of [d.acheteur, d.compte])', 'for (const k of [d.compte])')],
      ['neutre retire toujours le pseudo', (b) => b.replace("if (!val.pseudo) t = t.replace(", "t = t.replace(")],
      ['lotAvant oublié', (b) => b.replace('else if (lotPermis && R.lotAvant)', 'else if (false)')],
      ['la clé partie n’est plus notée', (b) => b.replace('await noterVersionCle(uid, body.recipientId, version.cle);', '')],
    ];
    const mutApp = [
      ['insertion en fin de texte', (m) => m.replace("const a = Number.isInteger(debut) && debut >= 0 && debut <= t.length ? debut : t.length;", 'const a = t.length;')],
      ['migration oubliée', (m) => m.replace("const l = [a.message].concat(Array.isArray(a.variantes) ? a.variantes : []).slice(0, 5);", 'const l = [];')],
      ['aperçu sans offre invente {prix_offre}', (m) => m.replace("const of = offre && Number(offre.prix) > 0 ? { prix: Number(offre.prix) } : null;", 'const of = { prix: 1 };')],
      ['écriture qui perd lot/règles', (m) => m.replace('const base = avant || { lot: [], regles: [] };', 'const base = { lot: [], regles: [] };')],
    ];
    let ok = true;
    for (const [nom, f] of mutations) { const b2 = f(BG); if (b2 === BG) { console.log('❌ mutation sans effet : ' + nom); ok = false; continue; } const r = await verifier(b2, MOD, EC); console.log((r.length ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + r.length + ' rouge(s)'); if (!r.length) ok = false; }
    for (const [nom, f] of mutApp) { const m2 = f(MOD); if (m2 === MOD) { console.log('❌ mutation sans effet : ' + nom); ok = false; continue; } const r = await verifier(BG, m2, EC); console.log((r.length ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + r.length + ' rouge(s)'); if (!r.length) ok = false; }
    process.exit(ok ? 0 : 1);
  }
  const fautes = await verifier(BG, MOD, EC);
  if (fautes.length) { for (const f of fautes) console.log('❌ ' + f); console.log(`❌ audit-favoris-modeles : ${fautes.length} rouge(s)`); process.exit(1); }
  console.log('✅ audit-favoris-modeles : 1000 envois × 3 modèles (pseudo lu, sans pseudo, marque inconnue, textes d’avant) — tous partent, jamais deux fois de suite ; 1 modèle part toujours ; règle de l’app tenue');
}
principal().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
