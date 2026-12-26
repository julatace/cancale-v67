// ═══════════════════════════════════════════════════════════════════════════
// « TOUT VA BIEN ? » — CE QUI TOURNE (27 nov. 2026) : les lectures et la forme
// ═══════════════════════════════════════════════════════════════════════════
// La règle (quel état pour quel morceau) est src/toutVaBienSondes.js ; ici, les TROIS lectures en plus de
// celles de la page (`useEtatCapture`) — le serveur (/api/sante, public), la réception des e-mails
// (/api/email-rattacher?mode=reception, SA session) et la file des favoris de chaque compte Vinted
// (/api/compte?mode=favoris&carte=1, une LECTURE : la décision GET de la file n'écrit rien,
// api/_lib/neutre-cas.js) — puis une rangée par morceau. Une lecture ratée rend `null` (jamais `[]`).
// Relues à chaque « Revérifier » de la page (la date de la lecture de la page change).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Groupe, Rangee, Pourquoi } from './natif/index.js';
import { tr } from './i18n/index.js';
import { sbAuth, SUPABASE_URL } from './App.jsx';
import { requeteJsonBornee } from './requeteJsonBornee.js';
import { sondesToutVaBien } from './toutVaBienSondes.js';

export const FAVORIS_COMPTES_MAX = 12;   // au plus 12 comptes lus (une requête chacun, en parallèle)
const lireJson = async (url, init, delai = 10000) => {
  try { const r = await requeteJsonBornee(url, { cache: 'no-store', ...(init || {}) }, delai); return r.ok && r.json && typeof r.json === 'object' ? r.json : null; }
  catch (_) { return null; }
};

// `etat` : celui de `useEtatCapture({ complet: true })`. Rend { sante, reception, favoris } (trois états chacun).
export function useLecturesSondes(etat) {
  const [lu, setLu] = React.useState({ sante: undefined, reception: undefined, favoris: undefined, ebayDirect: undefined });
  const tour = etat && etat.at;
  const comptes = etat ? etat.vinted : undefined;
  const cle = Array.isArray(comptes) ? comptes.filter((c) => !c.masque && !c.banni).map((c) => c.id).join(',') : String(comptes);
  React.useEffect(() => {
    if (!tour) return undefined;
    let mort = false;
    setLu({ sante: undefined, reception: undefined, favoris: undefined, ebayDirect: undefined });
    const poser = (k, v) => { if (!mort) setLu((x) => ({ ...x, [k]: v })); };
    lireJson('/api/sante', { headers: sbAuth() }).then((j) => {   // (24 déc., n° 71) avec SA session (chiffrement du jeton eBay)
      poser('sante', j && j.ok === true ? j : null); if (j && j.ok === true && j.ebay !== undefined) import('./ebay/quotaEbay.js').then((m) => m.publierQuotaEbay(j.ebay)).catch(() => {}); });
    // (24 déc., ebay-quota) « En direct » : SA ligne `ebay_direct` (VRM, aucun appel à eBay), projetée ; ratée ⇒ null.
    lireJson(`${SUPABASE_URL}/rest/v1/app_data?id=eq.ebay_direct&select=ab:data->abonnements,recu:data->>recuLe&limit=1`, { headers: sbAuth() })
      .then((j) => poser('ebayDirect', !Array.isArray(j) ? null : j[0] ? { actif: Object.values((j[0].ab && typeof j[0].ab === 'object') ? j[0].ab : {}).some((a) => a && a.actif === true), recu: j[0].recu || null } : { actif: false, recu: null }));
    lireJson('/api/email-rattacher?mode=reception', { headers: sbAuth() }, 15000).then((j) => poser('reception', j && j.ok === true ? j : null));
    if (!Array.isArray(comptes)) poser('favoris', comptes === undefined ? undefined : null);
    else {
      const liste = comptes.filter((c) => c && !c.masque && !c.banni && /^[1-9]\d{0,19}$/.test(String(c.id))).slice(0, FAVORIS_COMPTES_MAX);
      Promise.all(liste.map(async (c) => {
        const j = await lireJson(`/api/compte?mode=favoris&uid=${encodeURIComponent(c.id)}&carte=1`, { headers: sbAuth() });
        return { uid: String(c.id), nom: c.nom || '', carte: j && j.ok === true && j.carte && typeof j.carte === 'object' ? j.carte : null };
      })).then((l) => poser('favoris', l));
    }
    return () => { mort = true; };
  }, [tour, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  return lu;
}

const T = (x) => (x && x.k ? tr(x.k, x.v) : '');
// LE geste d'une rangée, dans la forme que `faire` de la page sait jouer (src/ToutVaBien.jsx).
export function gesteSonde(s, { gestePoint, inst, liensSite }) {
  const g = s && s.geste;
  if (!g) return null;
  if (g.type === 'extension') return gestePoint({ type: 'extension', geste: g.geste }, { inst });
  if (g.type === 'panne') return { code: 'page-extension' };
  if (g.type === 'compte') return gestePoint({ type: 'compte', plateforme: g.plateforme }, { liensSite });
  if (g.type === 'aller') return { code: 'aller', aller: g.aller };
  if (g.type === 'lien') return { code: 'lien', lien: g.lien };
  return null;
}

// (1er déc., brancher-vrm — Julien : « compréhensible par un débutant en 3 secondes ») UNE ligne par souci : ce qui demande
// un geste en premier (son bouton), puis ce qui n'est pas su (« — » et sa raison sous « Pourquoi ? ») ; ce qui va bien est
// REPLIÉ dans une seule ligne (« 4 points vont bien »), qui se déplie d'un toucher. Plus de point gris muet : seul le vert
// (ça va) et l'encre (à faire) se dessinent.
function RangeeSonde({ s, faire, gesteDe }) {
  const g = gesteDe(s);
  // (10 déc., v4-suite-tvb — inventaire v4 n° 11 : « Pourquoi ? » écrit sur chaque ligne) La raison n'a plus sa ligne
  // « Pourquoi ? » : une rangée SANS geste se déplie d'un toucher (chevron) et montre sa raison dessous ; une rangée avec
  // un geste garde son geste au toucher, sa raison reste derrière « Pourquoi ? ».
  const [ouvert, setOuvert] = React.useState(false);
  const ext = s.cle === 'extension' && s.etat === 'geste';
  const raison = !!(s.pourquoi && s.pourquoi.length && (s.etat !== 'ok' || s.cle === 'extension'));
  const lignesRaison = raison ? s.pourquoi.map((p) => <p key={p.k + JSON.stringify(p.v || {})} className="vrm-tvb-sonde-raison">{T(p)}</p>) : null;
  const valeur = s.valeur === '—' ? '—' : s.valeur ? T(s.valeur) : s.etat === 'ok' ? tr('tvb.s.ok') : '';
  return (
    <Rangee titre={T(s.titre)} sousTitre={T(s.sous)} valeur={valeur} valeurForte={s.etat === 'geste'}
      icone={<span className="vrm-tvb-sonde-point" data-ton={s.etat}/>}
      onClick={g ? () => faire(g) : raison ? () => setOuvert((o) => !o) : null} fin={g || (raison && !ouvert) ? 'chevron' : null} className="vrm-tvb-sonde"
      pied={!raison ? null : g ? <Pourquoi attrs={{ 'data-tvb-sonde-pourquoi': s.cle }}>{lignesRaison}</Pourquoi>
        : ouvert ? <div className="vrm-tvb-sonde-raisons" data-tvb-sonde-pourquoi={s.cle}>{lignesRaison}</div> : null}
      attrs={{ 'data-tvb-sonde': s.cle, 'aria-expanded': !g && raison ? (ouvert ? 'true' : 'false') : undefined, 'data-tvb-sonde-etat': s.etat, 'data-tvb-sonde-geste': g ? g.code : undefined,
        ...(ext ? { 'data-tvb-point': 'extension:ici', 'data-tvb-type': 'extension', 'data-tvb-geste-code': g ? g.code : '' } : {}) }}/>
  );
}
const VA_BIEN = new Set(['ok', 'neutre']);
export function SondesToutVaBien({ sondes, faire, gesteDe }) {
  const [deplie, setDeplie] = React.useState(false);
  if (!Array.isArray(sondes) || !sondes.length) return null;
  const rang = { geste: 0, passu: 1, lecture: 2 };
  const soucis = sondes.filter((s) => !VA_BIEN.has(s.etat)).sort((a, b) => (rang[a.etat] ?? 3) - (rang[b.etat] ?? 3));
  const bien = sondes.filter((s) => VA_BIEN.has(s.etat));
  return (
    <Groupe titre={tr('tvb.s.groupe')} attrs={{ 'data-tvb-sondes': sondes.length, 'data-tvb-soucis': soucis.length }}>
      {soucis.map((s) => <RangeeSonde key={s.cle} s={s} faire={faire} gesteDe={gesteDe}/>)}
      {bien.length ? (
        <Rangee titre={tr('tvb.s.okRepli', { n: bien.length })} icone={<span className="vrm-tvb-sonde-point" data-ton="ok"/>} fin={deplie ? null : 'chevron'}
          onClick={() => setDeplie((d) => !d)} className="vrm-tvb-sonde"
          attrs={{ 'data-tvb-ok-repli': deplie ? 'ouvert' : 'ferme', 'aria-expanded': deplie ? 'true' : 'false' }}/>
      ) : null}
      {deplie ? bien.map((s) => <RangeeSonde key={s.cle} s={s} faire={faire} gesteDe={gesteDe}/>) : null}
    </Groupe>
  );
}

// Les rangées, calculées par LA règle (src/toutVaBienSondes.js).
export function calculerSondes({ etat, nav, lectures, attendue, quand, passuSites }) {
  const contact = Array.isArray(etat.appareils) && etat.appareils.length ? Math.max(...etat.appareils.map((a) => a.at || 0)) || null : null;
  return sondesToutVaBien({ nav, contact, attendue, quand, lignes: etat.lignes, pannes: etat.pannes, passuSites, appareils: etat.appareils,
    reception: lectures.reception, sante: lectures.sante, favoris: lectures.favoris, ebayDirect: lectures.ebayDirect, maintenant: etat.maintenant });
}
