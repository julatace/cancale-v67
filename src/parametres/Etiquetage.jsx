// ════════════════════════════════════════════════════════════════════════════
//  « ÉTIQUETAGE » (20 déc., lot etiquetage)
//  Julien : « il y en a qui raisonneront peut-être pas avec VRM, donc c'est important de s'adapter » — « demander à
//  l'utilisateur s'il veut imprimer le titre ou pas, ou le dernier numéro dans son annonce, le numéro, étiquetage…
//  avec un système de SKU ».
//
//  UN réglage, dans `vrm_tampons` (synchronisé, un seul propriétaire, src/impression/tampons.js) :
//    · les cases : N° VRM · Ma référence · Titre (plusieurs à la fois, ou aucune : « Créé par vrm.center » reste) ;
//    · la règle de SA référence : fin du titre · fin de la description · après un préfixe (« SKU: », « # », « Réf »…) ;
//    · l'aperçu EN DIRECT sur 3 de ses annonces (`vinted_annonce_numeros`, leurs descriptions lues dans
//      `vinted_item_details` par identité) — ce que la règle LIT, ou « Référence pas trouvée ». Sans annonce : 3 exemples
//      inventés, marqués « Exemples ».
//  Posé une fois à la première impression (`EtiquetagePremiere`, dans la question du papier), puis dans Réglages → Imprimante.
//  ⚠️ Sa référence n'est JAMAIS un N° de VRM : lue par `lireSku`, écrite telle quelle, hors de `cleNum` et du pool.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import '../styles-impression.css';   // (21 déc.) les tuiles de l'étiquetage : rayon 12, UNE diode pour « posé »
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { C, load, lireFichesPage, reglageTamponsChoisi, ecrireReglageTampons } from '../App.jsx';
import { REGLES_SKU, MOTS_SKU, MAX_PREFIXE_SKU, lireSku, avecEtiquetage, avecCasesEtiquetage } from '../impression/tampons.js';
import { Bouton as BoutonNatif } from '../natif/Bouton.jsx';
import { numeroDuVendeur } from '../etiquetage/numeroVendeur.js';
import { reglageNumeroVendeurChoisi } from '../etiquetage/numeroVendeurApp.js';

const raisonSku = (r) => (r === 'ambigu' ? tr('etiq.raison.ambigu') : r === 'descriptionPasLue' ? tr('etiq.raison.descriptionPasLue') : r === 'prefixeVide' ? tr('etiq.raison.prefixeVide') : tr('etiq.raison.pasTrouve'));
export { raisonSku };
const libRegle = (r) => (r === 'numero' ? tr('etiq.regle.numero') : r === 'mots_titre' ? tr('etiq.regle.motsTitre') : r === 'mots_desc' ? tr('etiq.regle.motsDesc') : r === 'description' ? tr('etiq.regle.description') : r === 'prefixe' ? tr('etiq.regle.prefixe') : tr('etiq.regle.titre'));
const ditRegle = (r) => (r === 'numero' ? tr('etiq.regle.numero.dit') : r === 'mots_titre' ? tr('etiq.regle.motsTitre.dit') : r === 'mots_desc' ? tr('etiq.regle.motsDesc.dit') : r === 'description' ? tr('etiq.regle.description.dit') : r === 'prefixe' ? tr('etiq.regle.prefixe.dit') : tr('etiq.regle.titre.dit'));
const exemplesInventes = () => [
  { id: 'ex1', titre: tr('etiq.ex1.titre'), description: tr('etiq.ex1.desc') },
  { id: 'ex2', titre: tr('etiq.ex2.titre'), description: tr('etiq.ex2.desc') },
  { id: 'ex3', titre: tr('etiq.ex3.titre'), description: tr('etiq.ex3.desc') },
];

// 3 de SES annonces (les dernières fiches portant un titre), leur description lue par identité (`vinted_item_details`).
// Rend { etat: 'charge' | 'pret', liste, exemple } ; aucune annonce ⇒ les exemples inventés (`exemple: true`).
function useExemples() {
  const [st, setSt] = React.useState(() => {
    const fiches = (() => { try { return load('vinted_annonce_numeros', {}) || {}; } catch (_) { return {}; } })();
    const ids = Object.keys(fiches).filter((id) => /^\d+$/.test(id) && fiches[id] && String(fiches[id].title || '').trim()).slice(-3).reverse();
    return ids.length ? { etat: 'charge', liste: ids.map((id) => ({ id, titre: String(fiches[id].title).trim() })), exemple: false } : { etat: 'pret', liste: exemplesInventes(), exemple: true };
  });
  React.useEffect(() => {
    if (st.etat !== 'charge') return undefined;
    let vivant = true;
    Promise.resolve(lireFichesPage(st.liste.map((x) => x.id))).catch(() => null).then((d) => {
      if (!vivant) return;
      setSt((s) => ({ ...s, etat: 'pret', liste: s.liste.map((x) => ({ ...x, ...(d && d[x.id] && typeof d[x.id].description === 'string' ? { description: d[x.id].description } : {}) })) }));
    });
    return () => { vivant = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return st;
}

// LE CHOIX (Réglages et la feuille de la première impression). `tampons` : le réglage lu ; `ecrire(n)` l'enregistre.
// `support` : 'a4' ou 'th' — les cases montrées sont celles du papier en service ; un toucher les pose pour les deux.
export function ChoixEtiquetage({ tampons, support = 'a4', ecrire }) {
  useLangue();
  const ex = useExemples();
  const c = (support === 'th' ? tampons.th : tampons.a4) || {};
  const e = tampons.etiquetage || { regle: 'titre', prefixe: '' };
  const [prefixe, setPrefixe] = React.useState(e.prefixe || '');
  React.useEffect(() => { setPrefixe(e.prefixe || ''); }, [e.prefixe]);
  const cocher = (k) => ecrire(avecCasesEtiquetage(tampons, { [k]: !c[k] }));
  // (27 déc.) Les trois règles de base d'abord ; les autres d'un toucher (« Autres règles »), d'office si c'est la sienne.
  const BASE = ['titre', 'description', 'prefixe'];
  const [toutes, setToutes] = React.useState(!BASE.includes(e.regle));
  const aucune = !c.num && !c.sku && !c.titre;
  const lib = { fontSize: 13, fontWeight: 600, color: C.text };
  const aide = { fontSize: 13, color: C.muted, lineHeight: 1.45, marginTop: 6 };
  return (
    <div className="vrm-etiq" data-etiq-reglage="" data-etiq-num={c.num ? '1' : '0'} data-etiq-sku={c.sku ? '1' : '0'} data-etiq-titre={c.titre ? '1' : '0'} data-etiq-regle={e.regle}>
      <div className="vrm-etiq-cases" role="group" aria-label={tr('etiq.titre')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(104px, 1fr))', gap: 8, marginTop: 10 }}>
        {['num', 'sku', 'titre'].map((k) => (
          <button key={k} type="button" className="vrm-etiq-tuile vrm-etiq-case" aria-pressed={c[k] ? 'true' : 'false'} data-etiq-case={k} data-coche={c[k] ? '1' : '0'} onClick={() => cocher(k)}>
            <span className="vrm-etiq-diode" aria-hidden="true"/>
            {k === 'num' ? tr('etiq.case.num') : k === 'sku' ? tr('etiq.case.sku') : tr('etiq.case.titre')}
          </button>
        ))}
      </div>
      {aucune ? <div style={aide} data-etiq-rien="">{tr('etiq.rien')}</div> : null}
      {c.sku ? (
        <div style={{ marginTop: 14 }} data-etiq-regles="">
          <div style={{ ...lib, marginBottom: 6 }}>{tr('etiq.regle')}</div>
          {/* (20 déc.) Une GRILLE, pas une rangée qui défile : les trois règles se voient toutes, à 390 comme dans la feuille de 1512. */}
          <div role="radiogroup" aria-label={tr('etiq.regle')} className="vrm-etiq-regles" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: 8 }}>
            {REGLES_SKU.filter((v) => toutes || BASE.includes(v) || v === e.regle).map((v) => {
              const on = e.regle === v;
              return (
                <button key={v} type="button" role="radio" aria-checked={on ? 'true' : 'false'} className="vrm-etiq-tuile vrm-etiq-regle" data-etiq-regle-choix={v} data-actif={on ? '1' : undefined}
                  onClick={() => { if (!on) ecrire(avecEtiquetage(tampons, { regle: v })); }}>
                  <span className="vrm-etiq-diode" aria-hidden="true"/>
                  {libRegle(v)}
                </button>
              );
            })}
          </div>
          {toutes ? null : <div style={{ marginTop: 8 }}><BoutonNatif variante="texte" taille="compact" onClick={() => setToutes(true)} attrs={{ 'data-etiq-regles-autres': '' }}>{tr('etiq.regle.autres')}</BoutonNatif></div>}
          <div style={aide}>{ditRegle(e.regle)}</div>
          {e.regle === 'mots_titre' || e.regle === 'mots_desc' ? (
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <span style={lib}>{tr('etiq.regle.mots')}</span>
              <input type="number" data-etiq-mots="" value={e.mots || MOTS_SKU.defaut} min={MOTS_SKU.min} max={MOTS_SKU.max} inputMode="numeric"
                onChange={(ev) => ecrire(avecEtiquetage(tampons, { mots: Number(ev.target.value) }))}
                style={{ minHeight: 44, width: 80, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 12px', fontSize: 16, background: C.bg, color: C.text, fontFamily: 'inherit' }}/>
            </label>
          ) : null}
          {e.regle === 'prefixe' ? (
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={lib}>{tr('etiq.prefixe')}</span>
              <input type="text" data-etiq-prefixe="" value={prefixe} maxLength={MAX_PREFIXE_SKU} placeholder={tr('etiq.prefixe.exemple')} autoComplete="off" spellCheck={false}
                onChange={(ev) => { setPrefixe(ev.target.value); ecrire(avecEtiquetage(tampons, { prefixe: ev.target.value })); }}
                style={{ minHeight: 44, width: 160, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 12px', fontSize: 16, background: C.bg, color: C.text, fontFamily: 'inherit' }}/>
            </label>
          ) : null}
          <div style={{ marginTop: 14 }} data-etiq-apercu={ex.etat} data-etiq-apercu-exemple={ex.exemple ? '1' : '0'}>
            <div style={{ ...lib, marginBottom: 6 }}>{ex.exemple ? tr('etiq.apercu.exemple') : tr('etiq.apercu')}</div>
            {ex.etat === 'charge' ? <div style={aide}>{tr('etiq.apercu.charge')}</div> : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
                {ex.liste.map((x, i) => {
                  const r = lireSku(e, { titre: x.titre, description: x.description, numeroVendeur: e.regle === 'numero' ? (numeroDuVendeur({ titre: x.titre, description: x.description }, reglageNumeroVendeurChoisi()).valeur || '') : '' });
                  return (
                    <li key={x.id} data-etiq-exemple={x.id} data-etat={r.etat} data-sku={r.etat === 'lu' ? r.sku : ''} data-raison={r.raison || ''}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderTop: i ? `1px solid ${C.border}` : 'none', minHeight: 44 }}>
                      <span style={{ flex: '1 1 auto', minWidth: 0, fontSize: 14, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.titre}</span>
                      {r.etat === 'lu'
                        ? <b style={{ flex: '0 0 auto', fontSize: 14, color: C.text, fontVariantNumeric: 'tabular-nums' }}>{tr('etiq.lu', { sku: r.sku })}</b>
                        : <span style={{ flex: '0 0 auto', fontSize: 13, color: C.muted }} title={raisonSku(r.raison)}>{tr('etiq.pasTrouvee')}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// LE BLOC de Réglages → Imprimante et bordereaux (au-dessus des tampons).
export function SectionEtiquetage({ tampons, support, ecrire }) {
  useLangue();
  return (
    <div data-etiq-section="" style={{ marginTop: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('etiq.titre')}</div>
      <div style={{ fontSize: 14, color: C.muted, marginTop: 4, lineHeight: 1.5 }}>{tr('etiq.phrase')}</div>
      <details style={{ marginTop: 4 }}><summary style={{ fontSize: 13, color: C.muted, cursor: 'pointer', minHeight: 32 }}>{tr('acc.pourquoi')}</summary><p style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{tr('etiq.pourquoi')}</p></details>
      <ChoixEtiquetage tampons={tampons} support={support} ecrire={ecrire}/>
    </div>
  );
}

// LA QUESTION DE LA PREMIÈRE IMPRESSION : posée DANS la question du papier (`ChoixPapier`, première fois seulement), sans
// étape de plus — toucher un papier lance l'impression comme avant, avec ce qui est coché ici (le N° de VRM proposé
// d'office). Le papier choisi range aussi « posée » (`etiquetage.vu`, Comptabilite `choisirPapier`). Qui a déjà son
// papier (Julien) n'est jamais questionné : le réglage est dans Réglages → Imprimante, à côté du papier.
export function EtiquetagePremiere() {
  useLangue();
  const [tampons, setTampons] = React.useState(() => reglageTamponsChoisi());
  const ecrire = (n) => { ecrireReglageTampons(n); setTampons(reglageTamponsChoisi()); };
  return (
    <div data-etiq-premiere="" style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('etiq.question.titre')}</div>
      <div style={{ fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 1.45 }}>{tr('etiq.question.phrase')}</div>
      <ChoixEtiquetage tampons={tampons} support="a4" ecrire={ecrire}/>
    </div>
  );
}

export default EtiquetagePremiere;
