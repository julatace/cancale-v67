// ── « PUBLIER SUR VINTED » DEPUIS eBAY (1er janv. 2027, lot v25-deux-sens) ─────────────────────────────────────────────
// Julien : « publier de eBay à Vinted et de Vinted à eBay, dans un sens et dans l'autre ». UNE feuille pour les trois portes :
// la rangée, la fiche, et « Publier sur Vinted » en tête de la liste (il coche plusieurs annonces).
// Chaque annonce est complétée dans les mots de Vinted (./versVintedFiche.js) : catégorie proposée « à vérifier », état, taille,
// couleur, marque ; ce que VRM n'a pas lu est NOMMÉ (« à finir sur Vinted »), jamais inventé, et n'empêche pas le brouillon.
// SON choix de catégorie est retenu pour cette catégorie eBay. L'envoi est celui d'avant : un BROUILLON Vinted par annonce, sur le
// compte qu'il touche, par l'extension et dans ses plafonds. Sans N° VRM : l'identité est l'annonce eBay (./liensEbayVinted.js).
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { CreerVintedAgir } from '../agir/Agir.jsx';
import { ficheVintedDepuisEbay } from './versVinted.js';
import { completerFicheVinted, ETATS_VINTED } from './versVintedFiche.js';
import { CLE_CATEGORIES_VINTED, retenirChoixVinted } from './versVintedCategorie.js';
import { feuillesArbreVinted } from './arbreVinted.js';
import { formulaireCategorie } from '../publier/catalogueVinted.js';
import { lireMarquesVinted, lireChampsVinted } from '../publier/catalogueVintedLecture.js';
import { plat } from './versEbay.js';
import './espace-ebay.css';
import './choixCategorieEbay.css';
import './versVinted.css';

export const VERS_VINTED_MAX = 20;
const fleche = (s) => String(s || '').replace(/\s*>\s*/g, ' › ');
const feuilles = feuillesArbreVinted();

// La catégorie Vinted d'une annonce : la choisie d'abord, les autres à un toucher, une recherche dans tout l'arbre de Vinted.
function ChoixCategorieVinted({ cat, onChoisir }) {
  const [q, setQ] = React.useState('');
  const mots = plat(q).split(/\s+/).filter((m) => m.length > 1);
  const trouvees = React.useMemo(() => (mots.length ? feuilles.filter((f) => { const c = plat(f.chemin); return mots.every((m) => c.includes(m)); }).slice(0, 12) : []), [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = mots.length ? trouvees : [cat.choisie, ...(cat.candidats || [])].filter(Boolean).filter((c, i, a) => a.findIndex((x) => String(x.id) === String(c.id)) === i).slice(0, 6);
  return (
    <div className="cve" data-vv-categories={base.length}>
      <div className="cve-liste" role="radiogroup" aria-label={tr('ebayVinted.cat')}>
        {base.map((c) => { const oui = !!cat.choisie && String(cat.choisie.id) === String(c.id); const l = String(c.chemin).split(' > '); return (
          <button key={c.id} type="button" role="radio" aria-checked={oui} className="cve-cat" data-vv-cat={c.id} onClick={() => { onChoisir({ id: String(c.id), chemin: c.chemin }); setQ(''); }}>
            <span className="cve-txt"><b>{l[l.length - 1]}</b><small>{fleche(l.slice(0, -1).join(' > '))}</small></span>
          </button>); })}
      </div>
      {mots.length && !trouvees.length ? <p className="cve-note" role="status">{tr('ebayVinted.cat.rien')}</p> : null}
      <div className="cve-cherche" role="search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('cve.chercherEx')} aria-label={tr('cve.chercher')} autoComplete="off" data-vv-cherche=""/></div>
    </div>
  );
}

// `items` : les annonces eBay à montrer · `numeroDe(it)` · `surVintedDe(it)` : 'oui' | 'non' | null · `seule` : une annonce (rangée, fiche).
// `M` : { load, modifierCle }. `onParti(itemIds)` : après un envoi accepté.
export default function FeuilleVersVinted({ items = [], numeroDe, surVintedDe, seule = false, M, SheetShell, confirmer, onFermer, onParti }) {
  const tout = React.useMemo(() => items.map((it) => { const n = numeroDe(it) || ''; return { it, id: String(it.itemId), n, etat: surVintedDe(it), r: ficheVintedDepuisEbay(it, n) }; }), [items, numeroDe, surVintedDe]);
  const pretes = tout.filter((x) => x.r.fiche && x.etat !== 'oui');
  const bloquees = {}; for (const x of tout) { const k = x.etat === 'oui' ? 'deja' : x.r.manque; if (k) bloquees[k] = (bloquees[k] || 0) + 1; }
  const [coches, setCoches] = React.useState(() => new Set(seule && pretes[0] ? [pretes[0].id] : []));
  const [ouverte, setOuverte] = React.useState(seule && pretes[0] ? pretes[0].id : '');
  const [choix, setChoix] = React.useState({});             // itemId → { categorie, etat }
  const [memoire, setMemoire] = React.useState(() => { try { return M.load(CLE_CATEGORIES_VINTED, null); } catch (_) { return null; } });
  const [marques, setMarques] = React.useState(null);
  const [tailles, setTailles] = React.useState({});         // catégorie Vinted → options | null
  const [partis, setPartis] = React.useState(() => new Set());
  React.useEffect(() => { let v = true; lireMarquesVinted().then((r) => { if (v && r && r.marques) setMarques(r.marques); }).catch(() => {}); return () => { v = false; }; }, []);
  const choisies = pretes.filter((x) => coches.has(x.id) && !partis.has(x.id)).slice(0, VERS_VINTED_MAX);
  const faites = React.useMemo(() => new Map(choisies.map((x) => [x.id, completerFicheVinted(x.r.fiche, x.it, { feuilles, memoire, marques, taillesDe: (id) => tailles[id] || null, choix: choix[x.id] || {} })])),
    [choisies.map((x) => x.id).join(), memoire, marques, tailles, choix]); // eslint-disable-line react-hooks/exhaustive-deps
  // Les tailles que Vinted propose pour CES catégories, quand l'extension les a déjà lues.
  const cats = [...new Set([...faites.values()].map((f) => f.categorie.choisie && String(f.categorie.choisie.id)).filter(Boolean))].sort().join();
  React.useEffect(() => { let v = true; for (const id of cats.split(',').filter((c) => c && !(c in tailles))) lireChampsVinted(null, id).then((r) => { if (!v) return; const f = r && r.champs ? formulaireCategorie(r.champs).champs.find((c) => c.cle === 'taille') : null; setTailles((t) => ({ ...t, [id]: f && f.options.length ? f.options : null })); }).catch(() => {}); return () => { v = false; }; }, [cats]); // eslint-disable-line react-hooks/exhaustive-deps
  const basculer = (id) => setCoches((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const cochables = pretes.filter((x) => !partis.has(x.id)).slice(0, VERS_VINTED_MAX).map((x) => x.id);
  const toutes = cochables.length > 0 && cochables.every((id) => coches.has(id));
  const poser = (id, p) => setChoix((c) => ({ ...c, [id]: { ...(c[id] || {}), ...p } }));
  const poserCategorie = (x, c) => {
    const idEbay = x.it.detail && x.it.detail.categoryId;
    poser(x.id, { categorie: c });
    if (idEbay) { const v = M.modifierCle(CLE_CATEGORIES_VINTED, {}, (b) => retenirChoixVinted(b, idEbay, c)); if (v) setMemoire({ ...v }); }
  };
  const nommer = (codes) => codes.map((k) => tr('ebayVinted.champ.' + k)).join(', ');
  const fiches = choisies.map((x) => { const f = faites.get(x.id); return { ...f.fiche, reponses: f.reponses }; });
  const pasRelues = choisies.filter((x) => x.etat == null).length, sansN = choisies.filter((x) => !x.n).length;
  return (
    <SheetShell onClose={onFermer} titre={tr('ebayVinted.publier')} maxWidth={560} data-ebay-vers-vinted-feuille={pretes.length}>
      <div className="eimp vv">
        {!pretes.length ? <p className="eimp-phrase" data-vv-vide="">{seule && tout[0] ? tr(tout[0].etat === 'oui' ? 'ebayVinted.deja' : 'ebayVinted.manque.' + tout[0].r.manque) : tr('ebayVinted.vide')}</p> : null}
        {!seule && pretes.length > 1 ? <div className="eimp-tete"><p className="eimp-phrase">{tr('ebayVinted.phrase')}</p>
          <button type="button" className="sb-lien eimp-tout" data-vv-tout={toutes ? '1' : '0'} onClick={() => setCoches(toutes ? new Set() : new Set(cochables))}>{toutes ? tr('eimp.toutDecocher') : tr('eimp.toutCocher')}</button></div> : null}
        {pretes.length ? <ul className="eimp-liste" aria-label={tr('ebayVinted.publier')}>
          {pretes.map((x) => { const f = faites.get(x.id), parti = partis.has(x.id), ouv = ouverte === x.id && !!f; return (
            <li key={x.id} className="eimp-ligne" data-vv-ligne={x.id} data-vv-num={x.n || ''} data-fait={parti ? '1' : undefined}>
              <label className="eimp-choix">
                {seule ? null : <input type="checkbox" checked={coches.has(x.id) || parti} disabled={parti || (!coches.has(x.id) && coches.size >= VERS_VINTED_MAX)} onChange={() => basculer(x.id)} data-vv-coche={x.id} aria-label={x.r.fiche.titre}/>}
                <img className="eimp-photo" src={x.r.fiche.photos[0]} alt="" loading="lazy" decoding="async" width={44} height={44}/>
                <span className="eimp-textes"><span className="eimp-nom">{(x.n ? 'N°' + x.n + ' · ' : '') + x.r.fiche.titre}</span>
                  <span className="eimp-detail">{parti ? tr('ebayVinted.parti') : monnaie(x.r.fiche.prix, 'EUR')}</span></span>
              </label>
              {f ? <div className="vv-details" data-vv-verifier={f.aVerifier.join()} data-vv-finir={f.aFinir.join()} data-vv-categorie={f.categorie.choisie ? f.categorie.choisie.id : ''}>
                <button type="button" className="vv-cat" aria-expanded={ouv} data-vv-ouvrir={x.id} onClick={() => setOuverte(ouv ? '' : x.id)}>
                  <span className="cve-txt"><small>{tr('ebayVinted.cat')}</small><b>{f.categorie.choisie ? fleche(f.categorie.choisie.chemin) : tr('ebayVinted.cat.choisir')}</b></span>
                  {f.aVerifier.includes('categorie') ? <span className="cve-verifier">{tr('cve.aVerifier')}</span> : null}</button>
                {ouv ? <><ChoixCategorieVinted cat={f.categorie} onChoisir={(c) => poserCategorie(x, c)}/>
                  <label className="cve-champ"><span>{tr('ebayVinted.champ.etat').replace(/^./, (c) => c.toUpperCase())}</span><select value={f.fiche.etat || ''} onChange={(e) => poser(x.id, { etat: e.target.value })} data-vv-etat={x.id}>
                    {f.fiche.etat ? null : <option value="">{tr('cve.q.choisir')}</option>}{ETATS_VINTED.map((e) => <option key={e} value={e}>{tr('ebayVinted.etat.' + ETATS_VINTED.indexOf(e))}</option>)}</select></label></> : null}
                {f.aVerifier.some((k) => k !== 'categorie') ? <p className="cve-note">{tr('ebayVinted.aVerifier', { l: nommer(f.aVerifier.filter((k) => k !== 'categorie')) })}</p> : null}
                {f.aFinir.length ? <p className="cve-note">{tr('ebayVinted.aFinir', { l: nommer(f.aFinir) })}</p> : null}
              </div> : null}
            </li>); })}
        </ul> : null}
        {!seule && Object.keys(bloquees).length ? <Pourquoi libelle={tr('ebayVinted.ecartees', { n: Object.values(bloquees).reduce((a, b) => a + b, 0) })} attrs={{ 'data-vv-ecartees': Object.keys(bloquees).join() }}>
          {Object.entries(bloquees).map(([k, n]) => <span key={k} className="eimp-raison">{n} · {tr(k === 'deja' ? 'ebayVinted.dejaCourt' : 'ebayVinted.manque.' + k)}</span>)}</Pourquoi> : null}
        {pretes.length ? <div className="vrm-fs-pied eimp-pied">
          {pasRelues ? <p className="eimp-etat" role="status" data-vv-pas-relu={pasRelues}>{tr('ebayVinted.pasSu.titre')} <Pourquoi>{tr('ebayVinted.pasSu.lot')}</Pourquoi></p> : null}
          {sansN ? <p className="eimp-etat" data-vv-sans-numero={sansN}>{tr('ebayVinted.sansNumero')} <Pourquoi>{tr('ebayVinted.sansNumero.aide')}</Pourquoi></p> : null}
          {fiches.length ? <CreerVintedAgir fiches={fiches} avant={async () => !pasRelues || !confirmer || !!(await confirmer({ title: tr('ebayVinted.pasSu.titre'), desc: tr('ebayVinted.pasSu.lot'), ok: tr('ebayVinted.pasSu.ok') }))} onParti={() => { const ids = choisies.map((x) => x.id); setPartis((p) => new Set([...p, ...ids])); if (onParti) onParti(ids); }}/> : partis.size ? null : <p className="eimp-etat" data-vv-coche-rien="">{tr('ebayVinted.coche')}</p>}
          {partis.size ? <p className="eimp-etat" role="status" data-vv-partis={partis.size}>{tr('ebayVinted.partis', { n: partis.size })}</p> : null}
          <p className="eimp-note">{tr('ebayVinted.brouillon')}</p>
        </div> : null}
      </div>
    </SheetShell>
  );
}
