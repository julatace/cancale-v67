// ── src/lotsGroupes/LotsGroupes.jsx — LES LOTS À PROPOSER, DANS FAVORIS (23 déc., ext. 5.783 `lotgroupe`) ──
// Julien (« vas-y fais tout », idée 2) : quand une personne a mis en favori au moins deux articles du MÊME compte, VRM le
// propose. La liste vient de l'extension (`vrm_lots_{uid}`, écrite par `publierLots` : seulement les lots au prix calculé —
// prix ≥ somme des planchers, prix mini sinon achat + 10 % ; sans plancher ⇒ aucun lot, compté ; membres exclus retirés).
// « Envoyer » ⇒ SA confirmation ⇒ UNE commande `lot` de la file (la porte `peutAgir`, geste `lot`) : l'extension de CE compte
// recalcule tout, compare la liste et le prix VUS ici et refuse s'ils ont changé ; exclusions, rythme, plafonds, captcha.
// Rien d'automatique. Trois états : undefined (on lit) · null (pas su : rien n'est montré comme « aucun ») · la ligne lue.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Vignette, Bouton } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { AUTH, CLOISONNE, SUPABASE_URL, sbAuth, withOwner, askConfirm } from '../App.jsx';
import { lireLigne } from '../ligneCas.js';
import { envoyerGeste, usePeutAgir } from '../agir/porte.js';
import { texteCourt } from '../agir/Agir.jsx';   // la ligne courte (audit-agir-boutons), jamais le paragraphe
import './lotsGroupes.css';

const ctxLigne = () => ({ url: SUPABASE_URL, entetes: sbAuth, avecOwner: withOwner, owner: AUTH.user && AUTH.user.id, cloisonne: CLOISONNE });
const eur = (c) => (Number.isFinite(c) ? (c / 100).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR' }) : '—');
// Un lot montrable : la personne par son n°, 2 à 10 articles par identité, un prix calculé au-dessus du plancher.
export function lotsMontrables(d) {
  const l = d && Array.isArray(d.lots) ? d.lots : [];
  return l.filter((g) => g && /^[1-9]\d{0,19}$/.test(String(g.receiver || '')) && Array.isArray(g.items) && g.items.length >= 2 && g.items.length <= 10
    && g.items.every((x) => x && /^\d{4,15}$/.test(String(x.itemId || ''))) && Number.isInteger(g.prixC) && Number.isInteger(g.plancherC) && g.prixC >= g.plancherC && g.prixC >= 100);
}

// (1er janv. 2027, captures de Julien) Un lot = ses articles avec leur photo (par n° d'annonce, `photos` : itemId → adresse), le prix et le
// bouton sur la même ligne. Au-delà de 3 articles, les suivants se déplient. Une photo pas lue ⇒ le pictogramme, jamais une autre.
const MONTRES = 3;
// La remise du lot, sur le prix de ses articles pris un par un (lu par l'extension) ; sans ce prix, rien n'est annoncé.
export const remiseLot = (g) => (Number.isFinite(g.sommeC) && g.sommeC > g.prixC ? Math.round((1 - g.prixC / g.sommeC) * 100) : 0);
function CarteLot({ g, etat, porte, photos, idRaison, onEnvoyer }) {
  const [tout, setTout] = React.useState(false);
  const plie = !tout && g.items.length > MONTRES, items = plie ? g.items.slice(0, MONTRES) : g.items, reste = g.items.length - MONTRES, r = remiseLot(g);
  return <div className="lotg-carte" role="listitem" data-lotg-lot={g.receiver} data-lotg-prix={g.prixC} data-lotg-etat={etat || ''} data-lotg-remise={r ? String(r) : undefined}>
    <div className="lotg-tete"><span className="lotg-rond" aria-hidden="true">{(String(g.pseudo || '').match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()}</span>
      <span className="lotg-qui"><b className="vrm-sensible" data-stream-type="acheteur">{g.pseudo || '—'}</b><small>{tr('lotg.aime', { n: g.items.length })}</small></span></div>
    <ul className="lotg-articles" data-lotg-colonnes={Math.min(MONTRES, items.length)}>{items.map((x, i) => <li key={x.itemId} data-lotg-article={x.itemId}>
      <span className="lotg-photo"><Vignette src={(photos && photos.get(String(x.itemId))) || ''} taille={64}/>{plie && i === MONTRES - 1 ? <button type="button" className="lotg-suite" data-lotg-suite={reste} aria-label={tr('lotg.suite', { n: reste })} onClick={() => setTout(true)}>+{reste}</button> : null}</span>
      <span className="lotg-nom">{x.titre || x.itemId}</span></li>)}</ul>
    <div className="lotg-pied">
      <span className="lotg-prix"><b>{eur(g.prixC)}</b>{r ? <span className="lotg-avant"><s aria-label={tr('lotg.sous', { n: g.items.length, prix: eur(g.prixC), somme: eur(g.sommeC) })}>{eur(g.sommeC)}</s><em>−{r}{'\u00a0'}%</em></span> : null}</span>
      {etat === 'parti' ? <span className="lotg-parti" data-lotg-parti="">{tr('lotg.parti')}</span>
        : <Bouton variante="teinte" ajuste indisponible={!porte.ok} onClick={onEnvoyer} attrs={{ 'data-lotg-envoyer': g.receiver, 'data-lotg-permis': porte.ok ? 'oui' : 'non', ...(porte.ok ? {} : { 'aria-describedby': idRaison }) }}>{etat === 'refus' ? tr('lotg.refus') : tr('lotg.envoyer')}</Bouton>}
    </div>
  </div>;
}

// (1er janv. 2027) Les lots lus de chaque compte, gardés le temps de la page : y revenir les montre tout de suite, puis les relit.
const MEMOIRE = new Map();
// `onN` : combien de lots se montrent (le raccourci en haut de l'écran, PiloteFavoris.jsx).
export default function LotsGroupes({ uid, photos = null, onN = null }) {
  const idRaison = React.useId();
  const cle = String((AUTH.user && AUTH.user.id) || '') + ':' + uid;   // l'appelant monte une liste par compte (`key`)
  const [d, setD] = React.useState(MEMOIRE.get(cle));
  const [etat, setEtat] = React.useState({});   // receiver → 'parti' | 'refus'
  const porte = usePeutAgir('vinted', uid, 'lot', 'file');
  React.useEffect(() => { let vivant = true;
    if (/^\d{1,20}$/.test(String(uid || ''))) lireLigne(`vrm_lots_${uid}`, ctxLigne()).then((l) => { if (l) MEMOIRE.set(cle, l.data || {}); if (vivant) setD((x) => (l ? l.data || {} : x || null)); });
    return () => { vivant = false; }; }, [uid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nLots = d ? lotsMontrables(d).length : 0;
  React.useEffect(() => { if (onN) onN(nLots); }, [nLots]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;   // pas encore lu, ou pas su : rien (jamais « aucun lot »)
  const lots = lotsMontrables(d);
  const sansP = Number(d.sansPlancher) || 0;
  if (!lots.length && !sansP) return null;
  const envoyer = async (g) => {
    const ok = await askConfirm({ title: tr('lotg.confirmer', { pseudo: g.pseudo || '—', n: g.items.length, prix: eur(g.prixC) }), ok: tr('lotg.oui'), cancel: tr('lotg.non') });
    if (!ok) return;
    const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'lot', distGeste: 'lot', args: { receiver: String(g.receiver), prix: g.prixC / 100, items: g.items.map((x) => String(x.itemId)) }, confirme: true });
    setEtat((e) => ({ ...e, [g.receiver]: r && (r.ok || r.raison === 'deja') ? 'parti' : 'refus' }));
  };
  return <div data-lotg={lots.length} data-lotg-uid={uid}>
    <section className="lotg" data-lotg-sans-plancher={sansP}>
      <h3 className="lotg-titre">{tr('lotg.titre')}{lots.length ? <span>{lots.length}</span> : null}</h3>
      {/* L'extension pas prête : la raison est dite UNE fois, en tête, pas sous chaque bouton. */}
      {!porte.ok && lots.length ? <p className="lotg-raison" id={idRaison} data-lotg-raison={porte.raison || ''}>{texteCourt(porte)}</p> : null}
      <div className="lotg-liste" data-plusieurs={lots.length > 1 ? '' : undefined} role="list">{lots.map((g) => <CarteLot key={g.receiver} g={g} etat={etat[g.receiver]} porte={porte} photos={photos} idRaison={idRaison} onEnvoyer={porte.ok ? () => envoyer(g) : undefined}/>)}</div>
      {sansP ? <p className="lotg-raison lotg-bas">{tr('lotg.sansPlancher', { n: sansP })}</p> : null}
    </section>
    <Pourquoi attrs={{ 'data-lotg-pourquoi': '' }}>{tr('lotg.pourquoi')}</Pourquoi>
  </div>;
}
