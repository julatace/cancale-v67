// ── ARGENT → FACTURES : FACTURES REÇUES ET « CE QUI CHANGE » (28 nov., lot banque-factures) ──
// Il dépose une facture fournisseur électronique (Factur-X, CII, UBL) téléchargée depuis SA
// plateforme agréée : VRM la lit (./lire.js), la range (`vrm_factures_recues` : le RÉSUMÉ lu,
// jamais le fichier), et propose l'achat du même montant ; c'est SON clic qui relie (§5).
// Puis, en mots simples, ce que la réforme demande et ce que VRM ne fait pas (il n'est pas
// une plateforme agréée) — sources : impots.gouv.fr (calendrier, formats du socle).
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';
import { lireFactureRecue, achatsPourFacture } from './lire.js';
import { empreinte } from '../banque/releve.js';
import { modifierLigneCas } from '../ligneCas.js';

export const CLE_FACTURES_RECUES = 'vrm_factures_recues';
const eurC = (c) => (c == null ? '—' : `${(c / 100).toFixed(2).replace('.', ',')} €`);
const jourFr = (j) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(j || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const MAX = 500;

// Pure (exécutée par l'audit) : range un résumé lu, refuse le même fichier deux fois.
export function rangerFactureRecue(actuel, lu, emp, maintenant = Date.now()) {
  const base = actuel && typeof actuel === 'object' ? actuel : {};
  const factures = Array.isArray(base.factures) ? base.factures : [];
  if (factures.some((f) => f && f.id === emp)) return undefined;
  const f = { id: emp, numero: lu.numero || '', type: lu.type || '', date: lu.date || '', devise: lu.devise || '', format: lu.format || '', fournisseur: lu.fournisseur || {}, ttc: lu.ttc, tva: lu.tva, lignes: (lu.lignes || []).slice(0, 5).map((l) => String(l.designation || '').slice(0, 120)), aVerifier: lu.aVerifier || [], at: new Date(maintenant).toISOString() };
  return { v: 1, ...base, factures: [f, ...factures].slice(0, MAX) };
}
export function relierFactureRecue(actuel, id, achatId, maintenant = Date.now()) {
  const base = actuel && typeof actuel === 'object' ? actuel : null;
  if (!base || !Array.isArray(base.factures)) return undefined;
  if (achatId && base.factures.some((f) => f && f.id !== id && f.achat && f.achat.id === achatId)) return undefined;   // un achat, une facture reliée
  let vu = false;
  const factures = base.factures.map((f) => { if (!f || f.id !== id) return f; vu = true; const x = { ...f }; if (achatId) x.achat = { id: achatId, at: new Date(maintenant).toISOString(), par: 'clic' }; else delete x.achat; return x; });
  return vu ? { ...base, factures } : undefined;
}

export default function FacturesRecuesCarte({ deps, achats, icone = null }) {
  useLangue();
  const [donnee, setDonnee] = React.useState(undefined);
  const [message, setMessage] = React.useState('');
  const [ouvert, setOuvert] = React.useState('');
  const entree = React.useRef(null);
  const lire = React.useCallback(async () => {
    setDonnee(undefined);
    try {
      const r = await fetch(`${deps.base}/rest/v1/app_data?id=eq.${CLE_FACTURES_RECUES}&select=data`, { headers: deps.entetes(), cache: 'no-store' });
      if (!r.ok) { setDonnee(null); return; }
      const j = await r.json();
      setDonnee(Array.isArray(j) ? (j[0] && j[0].data) || { factures: [] } : null);
    } catch (_) { setDonnee(null); }
  }, [deps]);
  React.useEffect(() => { lire(); }, [lire]);
  const ecrire = async (modifier) => {
    const res = await modifierLigneCas({ base: deps.base, id: CLE_FACTURES_RECUES, entetes: (x) => ({ ...deps.entetes(), ...(x || {}) }), estampille: deps.estampille, modifier });
    if (res && res.ok) { if (!res.inchange) setDonnee(res.data); return res; }
    return null;
  };
  const fichier = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    setMessage(tr('frecues.lecture'));
    let oct; try { oct = new Uint8Array(await f.arrayBuffer()); } catch (_) { setMessage(tr('frecues.illisible')); return; }
    const lu = await lireFactureRecue(oct, f.name);
    if (!lu.ok) { setMessage(`${tr('frecues.illisible')} : ${lu.raison}`); return; }
    const emp = 'fr' + empreinte(oct);
    let deja = false;
    const res = await ecrire((actuel) => { const n = rangerFactureRecue(actuel, lu, emp); if (n === undefined) deja = true; return n; });
    setMessage(deja ? tr('frecues.deja') : res ? tr('frecues.rangee') : tr('frecues.ecritureKo'));
  };
  const relier = async (id, achatId) => { const r = await ecrire((a) => relierFactureRecue(a, id, achatId)); if (!r) setMessage(tr('frecues.ecritureKo')); };
  const retirer = async (id) => { const r = await ecrire((a) => (a && Array.isArray(a.factures) && a.factures.some((f) => f && f.id === id) ? { ...a, factures: a.factures.filter((f) => f && f.id !== id) } : undefined)); if (!r) setMessage(tr('frecues.ecritureKo')); };
  const achatsParId = new Map((Array.isArray(achats) ? achats : []).map((a) => [a.id, a]));
  const factures = donnee && Array.isArray(donnee.factures) ? donnee.factures : [];

  // (2 déc., lot argent-v2) Rien de rangé : UNE tuile icône + verbe (« Ajouter une facture reçue »), le même geste.
  const deposer = () => { setMessage(''); if (entree.current) { entree.current.value = ''; entree.current.click(); } };
  if (!message && (donnee === undefined || donnee === null || !factures.length)) return (
    <div data-frecues="" data-frecues-n={donnee ? '0' : ''} className="ars-tuile-place">
      <input ref={entree} type="file" accept=".pdf,.xml,application/pdf,application/xml,text/xml" hidden onChange={fichier} data-frecues-fichier=""/>
      <button type="button" className="ars-tuile" data-frecues-deposer={donnee ? '' : undefined} aria-busy={donnee === undefined ? 'true' : undefined}
        disabled={donnee === undefined} onClick={donnee === null ? lire : deposer}>
        <span className="ars-tuile-ic" aria-hidden="true">{icone}</span>
        <span className="ars-tuile-verbe">{tr('ars.tu.facture')}</span>
        {donnee === null ? <span className="ars-tuile-etat">—</span> : null}
      </button>
    </div>
  );
  return (
    <div data-frecues="" className="ars-plein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input ref={entree} type="file" accept=".pdf,.xml,application/pdf,application/xml,text/xml" hidden onChange={fichier} data-frecues-fichier=""/>
      <Groupe titre={tr('frecues.titre')} pied={message} attrs={{ 'data-frecues-n': String(factures.length) }}>
        {donnee === undefined ? <Rangee titre={tr('frecues.lecture')} indisponible/> : null}
        {donnee === null ? <Rangee titre={tr('frecues.pasLu')} sousLignes={2} fin="chevron" onClick={lire}/> : null}
        {factures.map((f) => {
          const lie = f.achat ? achatsParId.get(f.achat.id) : null;
          const p = f.achat ? null : achatsPourFacture(f, achats);
          return (
            <Rangee key={f.id} titre={f.fournisseur && f.fournisseur.nom ? f.fournisseur.nom : '—'} sousTitre={tr('frecues.sous', { numero: f.numero || '—', date: jourFr(f.date), total: eurC(f.ttc) })}
              ton={f.aVerifier && f.aVerifier.length ? 'ambre' : undefined}
              note={f.aVerifier && f.aVerifier.length ? tr('frecues.aVerifier', { quoi: f.aVerifier.join(', ') }) : f.achat ? tr('frecues.reliee', { jour: jourFr(lie ? lie.jour : '') }) : p && p.etat === 'unique' ? tr('frecues.proposeAchat', { jour: jourFr(p.candidats[0].jour) }) : ''}
              attrs={{ 'data-frecue': f.id, 'data-frecue-etat': f.achat ? 'reliee' : p ? p.etat : '' }}
              pied={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {f.achat ? <Bouton variante="texte" ton="ambre" taille="compact" onClick={() => relier(f.id, null)}>{tr('banque.delier')}</Bouton> : null}
                {p && p.etat === 'unique' ? <Bouton taille="compact" onClick={() => relier(f.id, p.candidats[0].id)}>{tr('banque.relier')}</Bouton> : null}
                {p && p.etat === 'plusieurs' && ouvert === f.id ? p.candidats.map((a) => <Bouton key={a.id} taille="compact" onClick={() => relier(f.id, a.id)}>{tr('frecues.relierA', { jour: jourFr(a.jour) })}{a.titre ? ` · ${a.titre.slice(0, 24)}` : ''}</Bouton>) : null}
                {p && p.etat === 'plusieurs' && ouvert !== f.id ? <Bouton variante="texte" taille="compact" onClick={() => setOuvert(f.id)}>{tr('frecues.plusieurs', { n: p.candidats.length })}</Bouton> : null}
                <Bouton variante="destructif" taille="compact" confirmation={tr('frecues.retirer') + ' ?'} onClick={() => retirer(f.id)}>{tr('frecues.retirer')}</Bouton>
              </div>}/>
          );
        })}
        {donnee ? <Rangee titre={tr('frecues.deposer')} sousTitre={tr('frecues.deposerSous')} sousLignes={2} fin="chevron" onClick={() => { setMessage(''); if (entree.current) { entree.current.value = ''; entree.current.click(); } }} attrs={{ 'data-frecues-deposer': '' }}/> : null}
      </Groupe>
    </div>
  );
}

// Ce que la réforme demande — calendrier vérifié le 28 nov. 2026 sur impots.gouv.fr (guide
// « Facturation électronique : guide pratique de démarrage au 1er septembre 2026 », fiche 1) :
// réception obligatoire pour toutes les entreprises au 1er sept. 2026 via une plateforme agréée ;
// émission et e-reporting au 1er sept. 2027 pour les PME, TPE et micro-entreprises ; formats du
// socle : Factur-X, UBL, CII ; liste des plateformes agréées sur impots.gouv.fr.
export function Reforme() {
  useLangue();
  return (
    <Groupe titre={tr('reforme.titre')} attrs={{ 'data-reforme': '' }}>
      <Rangee lignes={2} titre={tr('reforme.recevoir')} sousTitre={tr('reforme.recevoirSous')} sousLignes={2}/>
      <Rangee lignes={2} titre={tr('reforme.emettre')} sousTitre={tr('reforme.emettreSous')} sousLignes={2}/>
      <Rangee lignes={2} titre={tr('reforme.particuliers')} sousTitre={tr('reforme.particuliersSous')} sousLignes={2}/>
      <Rangee lignes={2} titre={tr('reforme.faire')} sousTitre={tr('reforme.faireSous')} sousLignes={2} ton="ambre"/>
    </Groupe>
  );
}
