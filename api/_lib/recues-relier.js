// ════════════════════════════════════════════════════════════════════════════
//  (11 déc. 2026, colis-deduits) RELIER « <acheteur> a reçu sa commande » À SA VENTE — par identité.
//  Séparé de la lecture de l'e-mail (api/_lib/commande-recue.js) : la règle de départ
//  (api/_lib/depart-vente.js) l'emporte partout dans l'app, la lecture de l'e-mail n'y sert pas
//  (budget de vitesse). Aucun import : rien d'autre n'entre avec lui.
// ════════════════════════════════════════════════════════════════════════════
export const PREFIXE_RECUE = 'email_recu_';
const str = (v) => String(v == null ? '' : v).trim();
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };

// ── LE RAPPROCHEMENT, PAR IDENTITÉ ───────────────────────────────────────────
// Les états d'une vente encore EN COURS (détail de la transaction) : payée, suspendue, retour initié.
// Une vente finalisée (450), annulée (≥ 500) ou en échec (220) n'est plus candidate par le pseudo.
export const ETATS_EN_COURS = Object.freeze(['230', '430', '440']);
// lignes     : les e-mails « reçue » (`ligneRecue` / `recueDUnGarde`, ou les scalaires du serveur
//              { cle, pseudo, conv, tx|transaction, at|emailAt, r|receivedAt }) — null = pas su ;
// acheteurs  : le détail des transactions [{ tx, th (conversation), bl (pseudo), s (état), side }] —
//              null = pas su (le pseudo ne relie alors rien) ;
// convParTx  : { tx → conversation } de la liste des ventes (facultatif) ;
// enAttente  : les transactions que Vinted dit encore « à expédier » (Set / tableau, facultatif) : une
//              d'elles sans acheteur connu interdit le rapprochement par pseudo.
// Rend { parTx: Map tx → { at, par, pseudo, cle }, nonRelies: [{ cle, pseudo, raison, n }] } ou null.
export function relierRecues(lignes, { acheteurs = null, convParTx = null, enAttente = null } = {}) {
  if (!Array.isArray(lignes)) return null;
  const ventes = new Map();   // tx → { conv, pseudo, enCours }
  const vente = (tx) => { const k = str(tx); if (!/^\d{6,20}$/.test(k)) return null; if (!ventes.has(k)) ventes.set(k, { conv: '', pseudo: '', enCours: false }); return ventes.get(k); };
  if (Array.isArray(acheteurs)) for (const a of acheteurs) {
    if (!a || (a.side != null && str(a.side) !== 'seller')) continue;
    const v = vente(a.tx); if (!v) continue;
    if (str(a.th)) v.conv = str(a.th).toLowerCase();
    if (str(a.bl)) v.pseudo = str(a.bl);
    if (ETATS_EN_COURS.includes(str(a.s))) v.enCours = true;
  }
  if (convParTx && typeof convParTx === 'object') for (const [tx, c] of (convParTx instanceof Map ? convParTx : Object.entries(convParTx))) {
    const v = vente(tx); if (v && str(c) && !v.conv) v.conv = str(c).toLowerCase();
  }
  const attente = new Set([...(enAttente instanceof Set ? enAttente : Array.isArray(enAttente) ? enAttente : [])].map(str).filter(Boolean));
  for (const tx of attente) { const v = vente(tx); if (v) v.enCours = true; }
  const parConv = new Map(), parPseudo = new Map();
  for (const [tx, v] of ventes) {
    if (v.conv) { if (!parConv.has(v.conv)) parConv.set(v.conv, new Set()); parConv.get(v.conv).add(tx); }
    if (v.pseudo && v.enCours) { const k = v.pseudo.toLowerCase(); if (!parPseudo.has(k)) parPseudo.set(k, new Set()); parPseudo.get(k).add(tx); }
  }
  // Une vente qui attend l'envoi, dont l'acheteur n'est pas lu : elle peut être au même acheteur.
  const inconnus = [...attente].filter((tx) => { const v = ventes.get(tx); return !v || !v.pseudo; });
  const parTx = new Map(), nonRelies = [];
  const poser = (tx, l, par) => {
    const at = msDe(l.at != null ? l.at : l.emailAt) ?? msDe(l.r != null ? l.r : l.receivedAt);
    const a = parTx.get(tx);
    if (!a || (at != null && (a.at == null || at < a.at))) parTx.set(tx, { at, par, pseudo: str(l.pseudo), cle: str(l.cle || l.cleLigne) });
  };
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    const cle = str(l.cle || l.cleLigne), pseudo = str(l.pseudo), conv = str(l.conv).toLowerCase(), tx = str(l.tx != null ? l.tx : l.transaction);
    // 1. le n° de transaction de l'e-mail : l'identité de la vente.
    if (/^\d{6,20}$/.test(tx)) { poser(tx, l, 'transaction'); continue; }
    // 2. la conversation de l'e-mail.
    if (conv) {
      const s = parConv.get(conv);
      if (s && s.size === 1) { poser([...s][0], l, 'conversation'); continue; }
      if (s && s.size > 1) { nonRelies.push({ cle, pseudo, raison: 'conversation-ambigue', n: s.size }); continue; }
    }
    // 3. le pseudo de l'acheteur, s'il désigne UNE vente en cours (et rien d'inconnu à côté).
    if (!pseudo) { nonRelies.push({ cle, pseudo, raison: 'sans-identite', n: 0 }); continue; }
    if (!Array.isArray(acheteurs)) { nonRelies.push({ cle, pseudo, raison: 'acheteurs-pas-lus', n: 0 }); continue; }
    const cands = [...(parPseudo.get(pseudo.toLowerCase()) || [])].filter((t) => { const v = ventes.get(t); return !(conv && v && v.conv && v.conv !== conv); });
    if (cands.length > 1) { nonRelies.push({ cle, pseudo, raison: 'pseudo-ambigu', n: cands.length }); continue; }
    if (inconnus.length) { nonRelies.push({ cle, pseudo, raison: 'acheteur-inconnu', n: inconnus.length }); continue; }
    if (cands.length === 1) { poser(cands[0], l, 'pseudo'); continue; }
    nonRelies.push({ cle, pseudo, raison: 'aucune-vente', n: 0 });
  }
  return { parTx, nonRelies };
}

// ── CE QUE LE SERVEUR ET L'APP LISENT (scalaires, §4.4) ─────────────────────
export const SELECT_RECUE = 'cle:id,pseudo:meta->>pseudo,conv:meta->>conv,tx:meta->>transaction,at:meta->>emailAt,r:meta->>receivedAt,account:meta->>account';
export const REQ_RECUES = `app_data?id=like.${PREFIXE_RECUE}*&select=${SELECT_RECUE}`;
// Le détail des transactions EN COURS, côté vendeur : la conversation et le pseudo de l'acheteur (projection
// de trois champs : jamais `select=data`, une ligne de détail pèse ~26 Ko).
export const REQ_ACHETEURS = `app_data?id=like.harvest_*_txn_*&meta->>status=in.(${ETATS_EN_COURS.join(',')})&select=tx:meta->>id,s:meta->>status,side:data->payload->transaction->>user_side,th:data->payload->transaction->>user_msg_thread_id,bl:data->payload->transaction->buyer->>login`;
