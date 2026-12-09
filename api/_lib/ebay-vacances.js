// ════════════════════════════════════════════════════════════════════════════
//  LE MODE VACANCES SUR eBAY, CÔTÉ SERVEUR (9 déc. 2026, lot mode-vacances)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Mode vacances partout en un geste ». Sur eBay, l'API officielle n'a pas d'interrupteur « absent »
// (le « Time away » du Seller Hub n'a pas d'appel public ; `SetStorePreferences` ne vaut que pour les boutiques et
// est retiré). Le geste natif que l'API permet : ALLONGER LE DÉLAI D'ENVOI (`DispatchTimeMax`) de chaque annonce en
// ligne, par `ReviseFixedPriceItem` — l'acheteur voit l'envoi après le retour ; rien n'est supprimé, rien n'est
// mis hors ligne, aucun champ de livraison n'est envoyé (§2.8 : seuls l'identifiant et le délai partent).
//
// CE QUI NE CHANGE JAMAIS (tenu par scripts/audit-mode-vacances.cjs, faux eBay, mutations) :
//   · SON toucher : `confirme: true` exigé ICI (pas seulement à l'écran) ;
//   · L'AVANT EST LU, JAMAIS DEVINÉ : le délai de CHAQUE annonce est relu chez eBay (GetItem) avant d'y toucher, et
//     noté AVANT l'appel d'écriture (une note ratée ⇒ rien ne part) ; illisible ⇒ « pas su », l'annonce n'est pas
//     touchée ; un délai déjà au moins aussi long ⇒ laissé tel quel (« inchangé ») et jamais « remis » au retour ;
//   · « FAIT » SE PROUVE : relu chez eBay après l'écriture ; pas de réponse claire ⇒ « incertain », jamais « fait » ;
//   · LE RETOUR ne remet QUE ce que les vacances ont posé, et seulement si eBay montre ENCORE le délai posé (il l'a
//     changé lui-même entre-temps ⇒ « touché par toi », rien n'est écrit) ;
//   · une lecture de l'état ratée (base) n'écrit RIEN (§5 lire-fusionner-réécrire) ; l'état vit sous
//     `ebay_tokens_vacances` : la garde de la base (migration 014) interdit à un navigateur de l'écrire ;
//   · BORNÉ : au plus `LOT` annonces par appel et un budget de temps ; l'app rappelle tant qu'il en reste.
// ⚠️ NON MESURÉ : aucun appel réel à eBay d'ici — les noms viennent de la doc Trading (GetMyeBaySelling, GetItem,
//    ReviseFixedPriceItem, DispatchTimeMax) et des modules déjà en place ; servis par un faux eBay au banc.
// ════════════════════════════════════════════════════════════════════════════

export const ID_VACANCES = 'ebay_tokens_vacances';
// Les délais d'envoi qu'eBay propose (jours ouvrés). VRM prend le plus court qui couvre l'absence ; 30 au plus.
export const DELAIS_EBAY = Object.freeze([1, 2, 3, 4, 5, 10, 15, 20, 30]);
export const LOT = 5;
export const BUDGET_MS = 35000;
const PAGES_MAX = 10;
const JOUR = 86400000;
const ID_ANNONCE = /^\d{1,19}$/;
const DATE_ISO = /^\d{4}-\d{2}-\d{2}$/;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : null; };
const refDe = (compte) => (compte && !compte.principal && compte.cle ? String(compte.cle) : 'principal');

// Le délai à poser pour un retour le `au` (AAAA-MM-JJ, inclus) : les jours calendaires d'ici là, arrondis au délai
// d'eBay au-dessus. Rend { jours, delai, plafonne } · null (date illisible ou passée).
export function delaiPourRetour(au, maintenant = Date.now()) {
  if (!DATE_ISO.test(String(au || ''))) return null;
  const fin = Date.parse(au + 'T23:59:59Z');
  if (!Number.isFinite(fin) || fin < maintenant) return null;
  const jours = Math.max(1, Math.ceil((fin - maintenant) / JOUR));
  const delai = DELAIS_EBAY.find((d) => d >= jours);
  return delai ? { jours, delai, plafonne: false } : { jours, delai: DELAIS_EBAY[DELAIS_EBAY.length - 1], plafonne: true };
}

// Ce qu'eBay rend d'UNE annonce (GetItem) : { id, delai (null pas lu), actif, fixe }.
export function lireAnnonce(xml) {
  const it = balise(xml, 'Item');
  if (it == null) return null;
  const id = balise(it, 'ItemID');
  const d = balise(it, 'DispatchTimeMax');
  const st = balise(it, 'ListingStatus');
  const type = balise(it, 'ListingType');
  return { id: id && ID_ANNONCE.test(id) ? id : null, delai: d != null && /^\d{1,2}$/.test(d) ? Number(d) : null,
    actif: st == null ? null : /^Active$/i.test(st), fixe: type == null ? null : /^(FixedPriceItem|StoresFixedPrice)$/i.test(type) };
}
// Les identifiants d'une page d'ActiveList ; null = conteneur absent (pas lu).
export function annoncesActives(xml) {
  const c = balise(xml, 'ActiveList');
  if (c == null) return /<ActiveList\s*\/>/.test(String(xml || '')) ? { ids: [], pages: 1 } : null;
  const ids = []; const re = /<Item>([\s\S]*?)<\/Item>/g; let m;
  while ((m = re.exec(c))) { const id = balise(m[1], 'ItemID'); if (id && ID_ANNONCE.test(id) && !ids.includes(id)) ids.push(id); }
  const n = Number(balise(c, 'TotalNumberOfPages'));
  return { ids, pages: Number.isFinite(n) && n > 0 ? n : 1 };
}
export const xmlDelai = (id, delai) => `<Item><ItemID>${id}</ItemID><DispatchTimeMax>${Number(delai)}</DispatchTimeMax></Item>`;
const OUT_ITEM = '<OutputSelector>Item.ItemID</OutputSelector><OutputSelector>Item.DispatchTimeMax</OutputSelector><OutputSelector>Item.ListingType</OutputSelector><OutputSelector>Item.SellingStatus.ListingStatus</OutputSelector>';

// Les compteurs d'UN compte : ce que l'écran dit (« fait / à faire / pas su »).
export function compteurs(c) {
  const k = { n: 0, faits: 0, inchanges: 0, hors: 0, autres: 0, refuses: 0, incertains: 0, passu: 0, restent: 0, remis: 0, touches: 0, retourRestent: 0, retourIncertains: 0 };
  if (!obj(c) || !obj(c.items)) return k;
  for (const it of Object.values(c.items)) {
    if (!obj(it)) continue;
    k.n++;
    const e = it.e;
    if (e === 'afaire') k.restent++;
    else if (e === 'fait') k.faits++;
    else if (e === 'inchange') k.inchanges++;
    else if (e === 'hors') k.hors++;
    else if (e === 'autre') k.autres++;
    else if (e === 'refuse') k.refuses++;
    else if (e === 'incertain' || e === 'encours' || e === 'ecart') k.incertains++;
    else if (e === 'passu') k.passu++;
    if (c.sens === 'retour' && aRemettre(it)) {
      if (!it.r || it.r === 'encours') k.retourRestent++;
      if (it.r === 'remis') k.remis++;
      else if (it.r === 'touche') k.touches++;
      else if (it.r === 'incertain' || it.r === 'encours' || it.r === 'passu') k.retourIncertains++;
    }
  }
  return k;
}
// Une annonce dont les vacances ont (peut-être) changé le délai : posé ⇒ à remettre au retour. Un « inchangé »,
// un « refusé », un « pas su » n'ont rien posé : rien à remettre (jamais deviné).
export const aRemettre = (it) => !!it && ['fait', 'incertain', 'encours', 'ecart'].includes(it.e) && Number.isInteger(it.avant) && Number.isInteger(it.pose);
const vue = (c) => (!obj(c) ? { actif: false } : { actif: c.sens === 'depart' || (c.sens === 'retour' && !c.fini), sens: c.sens, au: c.au || '', delai: c.delai || null, at: c.at || null, fini: c.fini || null, compteurs: compteurs(c) });

// d : { lireDonnee, modifierDonnee, client(ctx) → { trading } | { ko }, horloge }
export function creerVacancesEbay(d) {
  const horloge = d.horloge || (() => Date.now());
  const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
  const lireEtat = async (owner) => { const e = await d.lireDonnee(ID_VACANCES, owner); return e === undefined ? undefined : { comptes: obj(e && e.comptes) || {} }; };
  // Une note pour CE compte (comparer-échanger sur `rev`, la règle de `modifierDonnee`) : true écrit, sinon rien n'est sûr.
  const noter = async (ctx, fn) => {
    const ref = refDe(ctx.compte);
    const w = await d.modifierDonnee(ID_VACANCES, ctx.owner, (x) => {
      const comptes = { ...(obj(x && x.comptes) || {}) };
      const c0 = obj(comptes[ref]) ? { ...comptes[ref], items: { ...(obj(comptes[ref].items) || {}) } } : null;
      const c1 = fn(c0);
      if (c1 === undefined) return undefined;
      comptes[ref] = c1;
      return { ...(obj(x) || {}), comptes };
    });
    return w === true;
  };
  const relire = async (client, id) => {
    const r = await client.trading('GetItem', `<ItemID>${id}</ItemID>${OUT_ITEM}`);
    if (!r || !r.ok) return null;
    const a = lireAnnonce(r.xml);
    return a && a.id === id ? a : null;
  };

  async function lire(b, ctx) {
    const e = await lireEtat(ctx.owner);
    if (e === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes vacances eBay — rien n\'a changé.');
    return { status: 200, body: { ok: true, ...vue(e.comptes[refDe(ctx.compte)]) } };
  }

  // PARTIR : SON toucher confirmé. Première fois : la liste des annonces EN LIGNE est relue chez eBay (toutes les pages,
  // 10 au plus) et rangée ; puis, à chaque appel, au plus LOT annonces (relue → notée → écrite → relue).
  async function partir(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Mode vacances non confirmé — rien n\'a changé sur eBay.');
    const t0 = horloge();
    const cible = delaiPourRetour(b.au, t0);
    if (!cible) return refus(400, 'date', 'La date de retour est illisible ou passée — rien n\'a changé sur eBay.');
    const e = await lireEtat(ctx.owner);
    if (e === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes vacances eBay — rien n\'a été envoyé.');
    const ref = refDe(ctx.compte);
    let c = e.comptes[ref];
    if (obj(c) && c.sens === 'retour' && !c.fini) return refus(409, 'retour-en-cours', 'Le retour de vacances est en cours sur ce compte — termine-le d\'abord.');
    const k = await d.client(ctx);
    if (!k || !k.client) return refus(502, (k && k.ko && k.ko.reason) || 'jeton', 'eBay n\'est pas joignable pour ce compte — rien n\'a été envoyé.');
    const client = k.client;
    if (!obj(c) || c.sens !== 'depart') {
      const ids = [];
      for (let p = 1, pages = 1; p <= pages; p++) {
        if (p > PAGES_MAX) return refus(503, 'trop', 'Trop d\'annonces à relire en une fois — rien n\'a été envoyé.');
        const r = await client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
        const l = r && r.ok ? annoncesActives(r.xml) : null;
        if (!l) return refus(503, 'pas-lu', 'eBay n\'a pas rendu tes annonces en ligne — rien n\'a été envoyé.');
        for (const id of l.ids) if (!ids.includes(id)) ids.push(id);
        pages = l.pages;
      }
      const neuf = { sens: 'depart', au: b.au, delai: cible.delai, at: t0, fini: null, items: Object.fromEntries(ids.map((id) => [id, { e: 'afaire' }])) };
      if (!(await noter(ctx, () => neuf))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay.');
      c = neuf;
    } else if (b.reessayer === true) {
      if (!(await noter(ctx, (x) => { if (!x) return undefined; for (const [id, it] of Object.entries(x.items)) if (obj(it) && it.e === 'passu') x.items[id] = { e: 'afaire' }; return x; }))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM.');
      const e2 = await lireEtat(ctx.owner); if (e2 === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes vacances eBay.');
      c = e2.comptes[ref];
    }
    const delai = Number(c.delai);
    const aFaire = Object.entries(c.items).filter(([, it]) => obj(it) && it.e === 'afaire').map(([id]) => id).slice(0, LOT);
    for (const id of aFaire) {
      if (horloge() - t0 > BUDGET_MS) break;
      const a = await relire(client, id);
      let note;
      if (!a) note = { e: 'passu', raison: 'lecture' };
      else if (a.actif === false) note = { e: 'hors' };
      else if (a.actif !== true || a.fixe == null || a.delai == null) note = { e: 'passu', raison: 'illisible' };
      else if (a.fixe === false) note = { e: 'autre', avant: a.delai };
      else if (a.delai >= delai) note = { e: 'inchange', avant: a.delai };
      if (note) { if (!(await noter(ctx, (x) => { if (!x || x.sens !== 'depart') return undefined; x.items[id] = note; return x; }))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM.'); continue; }
      // MARQUÉ AVANT : l'avant lu et le délai posé, puis l'écriture. Note ratée ⇒ rien ne part.
      if (!(await noter(ctx, (x) => { if (!x || x.sens !== 'depart') return undefined; x.items[id] = { e: 'encours', avant: a.delai, pose: delai }; return x; }))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay.');
      const w = await client.trading('ReviseFixedPriceItem', xmlDelai(id, delai), true);
      let fin;
      if (!w || !w.ack) fin = { e: 'incertain', avant: a.delai, pose: delai };
      else if (!w.ok) fin = w.refus ? { e: 'refuse', avant: a.delai, raison: String(w.err || '').slice(0, 140) } : { e: 'incertain', avant: a.delai, pose: delai };
      else {
        const apres = await relire(client, id);
        fin = !apres ? { e: 'incertain', avant: a.delai, pose: delai } : apres.delai === delai ? { e: 'fait', avant: a.delai, pose: delai } : { e: 'ecart', avant: a.delai, pose: delai, lu: apres.delai };
      }
      await noter(ctx, (x) => { if (!x || x.sens !== 'depart') return undefined; x.items[id] = fin; return x; });
    }
    const e3 = await lireEtat(ctx.owner);
    return { status: 200, body: { ok: true, ...vue(e3 === undefined ? c : e3.comptes[ref]) } };
  }

  // RENTRER : SON toucher confirmé. Ne remet QUE ce que les vacances ont posé, si eBay montre encore le délai posé.
  async function rentrer(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Retour non confirmé — rien n\'a changé sur eBay.');
    const t0 = horloge();
    const e = await lireEtat(ctx.owner);
    if (e === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes vacances eBay — rien n\'a été envoyé.');
    const ref = refDe(ctx.compte);
    let c = e.comptes[ref];
    if (!obj(c) || (c.sens !== 'depart' && c.sens !== 'retour')) return { status: 200, body: { ok: true, rien: true, ...vue(c) } };
    if (c.sens === 'retour' && c.fini) return { status: 200, body: { ok: true, ...vue(c) } };
    const k = await d.client(ctx);
    if (!k || !k.client) return refus(502, (k && k.ko && k.ko.reason) || 'jeton', 'eBay n\'est pas joignable pour ce compte — rien n\'a été envoyé.');
    const client = k.client;
    if (c.sens === 'depart') {
      if (!(await noter(ctx, (x) => (x ? { ...x, sens: 'retour', retourAt: t0 } : undefined)))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé.');
      c = { ...c, sens: 'retour' };
    }
    const lot = Object.entries(c.items).filter(([, it]) => aRemettre(it) && (!it.r || it.r === 'encours')).map(([id]) => id).slice(0, LOT);
    for (const id of lot) {
      if (horloge() - t0 > BUDGET_MS) break;
      const it = c.items[id];
      const a = await relire(client, id);
      let note;
      if (!a || a.delai == null) note = { r: 'passu' };
      else if (a.actif === false) note = { r: 'hors' };
      else if (a.delai === it.avant) note = { r: 'remis' };            // déjà à l'avant (une écriture « incertaine » n'avait rien changé)
      else if (a.delai !== it.pose) note = { r: 'touche', lu: a.delai };   // il l'a changé lui-même : rien n'est écrit
      if (note) { await noter(ctx, (x) => { if (!x) return undefined; x.items[id] = { ...x.items[id], ...note }; return x; }); continue; }
      if (!(await noter(ctx, (x) => { if (!x) return undefined; x.items[id] = { ...x.items[id], r: 'encours' }; return x; }))) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé.');
      const w = await client.trading('ReviseFixedPriceItem', xmlDelai(id, it.avant), true);
      let fin;
      if (!w || !w.ack || (!w.ok && !w.refus)) fin = { r: 'incertain' };
      else if (!w.ok) fin = { r: 'refuse', raison: String(w.err || '').slice(0, 140) };
      else { const apres = await relire(client, id); fin = apres && apres.delai === it.avant ? { r: 'remis' } : { r: 'incertain' }; }
      await noter(ctx, (x) => { if (!x) return undefined; x.items[id] = { ...x.items[id], ...fin }; return x; });
    }
    const e3 = await lireEtat(ctx.owner);
    let c3 = e3 === undefined ? c : e3.comptes[ref];
    const k3 = compteurs(c3);
    if (e3 !== undefined && obj(c3) && !c3.fini && k3.retourRestent === 0) { await noter(ctx, (x) => (x ? { ...x, fini: horloge() } : undefined)); c3 = { ...c3, fini: horloge() }; }
    return { status: 200, body: { ok: true, ...vue(c3) } };
  }

  return { lire, partir, rentrer };
}
