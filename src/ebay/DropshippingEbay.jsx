// ════════════════════════════════════════════════════════════════════════════
// eBAY · LA SECTION DROPSHIPPING (22 déc. 2026, chantier `dropshipping-ecrans-22dec`)
// ════════════════════════════════════════════════════════════════════════════
// Visible quand SON réglage est allumé (ou qu'un fournisseur est saisi : `sectionVisible`), rubrique `dropshipping` de l'onglet
// eBay. L'avertissement sur la règle d'eBay est montré la PREMIÈRE fois (allumer, ou ajouter un fournisseur) : la route le
// refuse sans `avertiVu`. Chaque bloc reprend SA règle (src/ebay/dropshipping.js, src/ebay/outilsPlus.js) :
//   commandes à passer · sous le plancher · ruptures · note par fournisseur · retours côté fournisseur · trésorerie ·
//   catalogue en BROUILLONS (jamais publiés par VRM). Refusé, toujours : recherche de produits chez d'autres, prix proposé,
//   commande automatique chez un détaillant. L'adresse de l'acheteur est LUE chez eBay au toucher, montrée pour être copiée,
//   jamais rangée.
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from 'react';
import { tr, monnaie, nombre, date as dateTr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille, Champ, Segmente } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { ficheFournisseur, nouvelIdFournisseur, commandesFournisseur, compterCommandes, adresseAcheteur, bonDeCommande, rupturesFournisseur, sousLePlancher, parFournisseur } from './dropshipping.js';
import { regleRetour, bilanRetour, tresorerie, brouillonsDuCatalogue } from './outilsPlus.js';
import { beneficeVente } from './beneficeVente.js';
import { etatPourSuivi } from './suivisLot.js';
import { etatCommandeEbay } from '../../api/_lib/ebay-etat-commande.js';
import { limiteEnvoiEbay } from '../../api/_lib/ebay-a-expedier.js';
import { useLu, ecrireEbay, LignePasSu, LigneEnCours, ChoixFichier, poserDsVisible } from './outilsCommun.jsx';
import './espace-ebay.css';

const eur = (v) => (v == null ? '—' : monnaie(v, 'EUR'));
const jour = (t) => (t ? dateTr(new Date(t).toISOString(), { day: 'numeric', month: 'short' }) : '—');
const etatDe = (o) => etatPourSuivi(o, etatCommandeEbay);
const pasSu = (x) => !x || x.ok === false;

// ── L'AVERTISSEMENT, LA PREMIÈRE FOIS ───────────────────────────────────────
export function AvertissementDs({ onAccepter, onFermer }) {
  return (
    <Feuille titre={tr('edso.ds.avert.titre')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'avertissement' }}>
      <p className="edso-phrase">{tr('edso.ds.avert.phrase')}</p>
      <Groupe>
        {['permis', 'interdit', 'delai', 'responsable'].map((k) => <Rangee key={k} titre={tr('edso.ds.avert.t.' + k)} sousTitre={tr('edso.ds.avert.' + k)} sousLignes={2} attrs={{ 'data-edso-avert': k }}/>)}
      </Groupe>
      <div className="edso-actions"><Bouton variante="plein" onClick={onAccepter} attrs={{ 'data-edso-avert-ok': '' }}>{tr('edso.ds.avert.ok')}</Bouton></div>
      <Pourquoi>{tr('edso.ds.avert.pourquoi')}</Pourquoi>
    </Feuille>
  );
}

// ── UN FOURNISSEUR ──────────────────────────────────────────────────────────
function FeuilleFournisseur({ compte, headers, fiche, onRangee, onFermer }) {
  const [f, setF] = useState(() => fiche || { id: nouvelIdFournisseur(), nom: '', contact: '', lien: '', delai: '', margeMin: '', retourPaye: null, retourRembourse: null, notes: '' });
  const [issue, setIssue] = useState('');
  const pose = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const propre = ficheFournisseur({ ...f, delai: f.delai === '' ? null : Number(f.delai), margeMin: f.margeMin === '' ? null : Number(String(f.margeMin).replace(',', '.')) });
  return (
    <Feuille titre={tr(fiche ? 'edso.ds.f.modifier' : 'edso.ds.f.ajouter')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'fournisseur' }}>
      <div className="edso-champs">
        <Champ libelle={tr('edso.ds.f.nom')} valeur={f.nom} onChange={pose('nom')} attrs={{ 'data-edso-f': 'nom' }}/>
        <Champ libelle={tr('edso.ds.f.contact')} valeur={f.contact} onChange={pose('contact')}/>
        <Champ libelle={tr('edso.ds.f.lien')} valeur={f.lien} onChange={pose('lien')} inputMode="url"/>
        <Champ libelle={tr('edso.ds.f.delai')} valeur={f.delai == null ? '' : String(f.delai)} onChange={pose('delai')} inputMode="numeric" suffixe={tr('edso.ds.f.jours')}/>
        <Champ libelle={tr('edso.ds.f.marge')} valeur={f.margeMin == null ? '' : String(f.margeMin)} onChange={pose('margeMin')} inputMode="decimal" suffixe="%"/>
      </div>
      <Groupe titre={tr('edso.ds.f.retours')}>
        <div className="edso-segment"><Segmente libelle={tr('edso.ds.f.paye')} valeur={f.retourPaye || null} onChange={(v) => setF((x) => ({ ...x, retourPaye: v || null }))}
          options={[{ cle: 'fournisseur', libelle: tr('edso.ds.paye.fournisseur') }, { cle: 'moi', libelle: tr('edso.ds.paye.moi') }, { cle: 'partage', libelle: tr('edso.ds.paye.partage') }]}/></div>
        <div className="edso-segment"><Segmente libelle={tr('edso.ds.f.rembourse')} valeur={f.retourRembourse || null} onChange={(v) => setF((x) => ({ ...x, retourRembourse: v || null }))}
          options={[{ cle: 'tout', libelle: tr('edso.ds.remb.tout') }, { cle: 'article', libelle: tr('edso.ds.remb.article') }, { cle: 'rien', libelle: tr('edso.ds.remb.rien') }]}/></div>
      </Groupe>
      <div className="edso-actions">
        <Bouton variante="plein" indisponible={!propre} onClick={async () => {
          const r = await ecrireEbay('dsecrire', { op: 'fournisseur', fiche: { ...propre, id: f.id }, avertiVu: true }, compte, headers);
          if (r && r.ok !== false) { onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus'));
        }} attrs={{ 'data-edso-f-ranger': '' }}>{tr('edso.ranger')}</Bouton>
        {fiche ? <Bouton variante="destructif" confirmation={tr('edso.ds.f.retirerQ')} onClick={async () => {
          const r = await ecrireEbay('dsecrire', { op: 'retirerFournisseur', id: fiche.id }, compte, headers);
          if (r && r.ok !== false) { onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus'));
        }}>{tr('edso.ds.f.retirer')}</Bouton> : null}
      </div>
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
    </Feuille>
  );
}

// ── UNE COMMANDE À PASSER : l'adresse lue, le bon à copier, « c'est commandé » ──
function FeuilleCommande({ compte, headers, c, confirm, onRangee, onFermer }) {
  const [cmd] = useLu('commande', compte, headers, { orderId: c.orderId });
  const adresse = cmd && cmd.ok !== false ? adresseAcheteur(cmd.order) : null;
  const bon = bonDeCommande(c, adresse, { ref: tr('edso.ds.bon.ref'), quantite: tr('edso.ds.bon.quantite'), commande: tr('edso.ds.bon.commande') });
  const [refF, setRefF] = useState(c.refF || '');
  const [suivi, setSuivi] = useState('');
  const [issue, setIssue] = useState('');
  const ecrire = async (payload) => { const r = await ecrireEbay('dsecrire', payload, compte, headers); if (r && r.ok !== false) { onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus')); };
  return (
    <Feuille titre={c.titre || c.orderId} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'commande' }}>
      <Groupe>
        <Rangee titre={tr('edso.ds.c.fournisseur')} valeur={c.nomFournisseur || '—'}/>
        <Rangee titre={tr('edso.ds.c.ref')} valeur={c.ref || '—'}/>
        <Rangee titre={tr('edso.ds.c.limite')} valeur={jour(c.limite)} valeurForte={!!c.retard}/>
      </Groupe>
      <Groupe titre={tr('edso.ds.c.bon')} attrs={{ 'data-edso-adresse': cmd === undefined ? 'en-cours' : adresse ? 'lue' : 'pas-su' }}>
        {cmd === undefined ? <LigneEnCours/> : !adresse ? <LignePasSu/> : <pre className="edso-bon">{bon}</pre>}
      </Groupe>
      <div className="edso-actions">
        <Bouton variante="teinte" indisponible={!adresse} onClick={async () => { try { await navigator.clipboard.writeText(bon); setIssue(tr('edso.copie')); } catch (_) { setIssue(tr('edso.copieKo')); } }} attrs={{ 'data-edso-copier-bon': '' }}>{tr('edso.copier')}</Bouton>
      </div>
      {c.etat === 'a-passer' ? <>
        <Champ libelle={tr('edso.ds.c.refF')} valeur={refF} onChange={setRefF}/>
        <div className="edso-actions"><Bouton variante="plein" onClick={async () => {
          if (!(await confirm({ title: tr('edso.ds.c.commandeeQ'), desc: tr('edso.ds.c.commandeeD', { f: c.nomFournisseur || '—' }), ok: tr('edso.ds.c.commandee'), cancel: tr('edso.annuler') }))) return;
          await ecrire({ op: 'commandee', cle: c.cle, refF, confirme: true });
        }} attrs={{ 'data-edso-commandee': c.cle }}>{tr('edso.ds.c.commandee')}</Bouton></div>
      </> : c.etat === 'passee' ? <>
        <Champ libelle={tr('edso.ds.c.suivi')} valeur={suivi} onChange={setSuivi}/>
        <div className="edso-actions">
          <Bouton variante="plein" indisponible={!suivi.trim()} onClick={() => ecrire({ op: 'suivi', cle: c.cle, suivi })}>{tr('edso.ranger')}</Bouton>
          <Bouton variante="destructif" confirmation={tr('edso.ds.c.annulerQ')} onClick={() => ecrire({ op: 'annulerCommandee', cle: c.cle })}>{tr('edso.ds.c.annuler')}</Bouton>
        </div>
      </> : null}
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
      <Pourquoi>{tr('edso.ds.c.pourquoi')}</Pourquoi>
    </Feuille>
  );
}

// ── UN RETOUR CÔTÉ FOURNISSEUR ─────────────────────────────────────────────
function FeuilleRetour({ compte, headers, x, onRangee, onFermer }) {
  const [rf, setRf] = useState(x.saisi && x.saisi.rembourseF != null ? String(x.saisi.rembourseF) : '');
  const [fr, setFr] = useState(x.saisi && x.saisi.fraisRetour != null ? String(x.saisi.fraisRetour) : '');
  const [issue, setIssue] = useState('');
  const lu = (v) => { const n = Number(String(v).replace(',', '.')); return String(v).trim() === '' ? null : Number.isFinite(n) && n >= 0 ? n : NaN; };
  const ok = !Number.isNaN(lu(rf)) && !Number.isNaN(lu(fr));
  return (
    <Feuille titre={x.c.titre || x.c.orderId} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'retour' }}>
      <div className="edso-champs">
        <Champ libelle={tr('edso.ds.r.rembourseF')} valeur={rf} onChange={setRf} inputMode="decimal" suffixe="€"/>
        <Champ libelle={tr('edso.ds.r.fraisRetour')} valeur={fr} onChange={setFr} inputMode="decimal" suffixe="€"/>
      </div>
      <div className="edso-actions"><Bouton variante="plein" indisponible={!ok} onClick={async () => {
        const r = await ecrireEbay('dsecrire', { op: 'retour', cle: x.c.cle, rembourseF: lu(rf), fraisRetour: lu(fr) }, compte, headers);
        if (r && r.ok !== false) { onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus'));
      }}>{tr('edso.ranger')}</Bouton></div>
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
    </Feuille>
  );
}

// ── LE CATALOGUE ⇒ BROUILLONS ──────────────────────────────────────────────
function FeuilleCatalogue({ compte, headers, ds, annonces, confirm, onRangee, onFermer }) {
  const [lu, setLu] = useState(null);
  const [issue, setIssue] = useState('');
  const enLigne = useMemo(() => new Set((annonces || []).map((a) => String((a && a.sku) || '').trim()).filter(Boolean)), [annonces]);
  const deja = useMemo(() => new Set(Object.keys((ds && ds.brouillons) || {})), [ds]);
  return (
    <Feuille titre={tr('edso.ds.cat.titre')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'catalogue' }}>
      <p className="edso-phrase">{tr('edso.ds.cat.phrase')}</p>
      <div className="edso-actions"><ChoixFichier onTexte={(t) => { setIssue(''); setLu(brouillonsDuCatalogue(t, { enLigne, deja })); }}/></div>
      {lu && lu.manque.length ? <Rangee titre={tr('edso.lot.manque', { liste: lu.manque.map((m) => tr('edso.col.' + m)).join(', ') })}/> : null}
      {lu && !lu.manque.length ? <Groupe titre={tr('edso.ds.cat.lu', { n: lu.brouillons.length, r: lu.refuses.length })} attrs={{ 'data-edso-brouillons': lu.brouillons.length, 'data-edso-refuses': lu.refuses.length }}>
        {lu.refuses.slice(0, 30).map((r) => <Rangee key={r._ligne + r.sku} titre={tr('edso.lot.ligne', { n: r._ligne, cmd: r.sku || '—' })} sousTitre={tr('edso.ds.cat.r.' + r.raison)} attrs={{ 'data-edso-raison': r.raison }}/>)}
      </Groupe> : null}
      {lu && lu.brouillons.length ? <div className="edso-actions"><Bouton variante="plein" onClick={async () => {
        if (!(await confirm({ title: tr('edso.ds.cat.q', { n: lu.brouillons.length }), desc: tr('edso.ds.cat.qd'), ok: tr('edso.ranger'), cancel: tr('edso.annuler') }))) return;
        const ajouter = Object.fromEntries(lu.brouillons.slice(0, 500).map((b) => [b.cle, b]));
        const r = await ecrireEbay('dsecrire', { op: 'brouillons', ajouter }, compte, headers);
        if (r && r.ok !== false) { onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus'));
      }} attrs={{ 'data-edso-ranger-brouillons': lu.brouillons.length }}>{tr('edso.ds.cat.ranger', { n: Math.min(500, lu.brouillons.length) })}</Bouton></div> : null}
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
      <Pourquoi>{tr('edso.ds.cat.pourquoi')}</Pourquoi>
    </Feuille>
  );
}

export default function DropshippingEbay({ compte = 'principal', headers, commandes = null, lireAnnonces = null, confirm, onSection }) {
  const [ds, relireDs, poserDs] = useLu('dslire', compte, headers);
  const [couts, relireC] = useLu('coutslire', compte, headers, { tout: true });
  const [argent, relireA] = useLu('argent', compte, headers);
  const [retours, relireR] = useLu('retours', compte, headers);
  const [annonces, setAnnonces] = useState(undefined);
  useEffect(() => { let stop = false; if (!lireAnnonces) { setAnnonces(null); return undefined; }
    Promise.resolve(lireAnnonces()).then((lu) => { if (!stop) setAnnonces(lu && Array.isArray(lu.items) && !(lu.illisibles || []).some((c) => (c && c.ref) === compte) ? lu.items.filter((x) => x && (x._compte || 'principal') === compte) : null); }, () => { if (!stop) setAnnonces(null); });
    return () => { stop = true; }; }, [compte, !!lireAnnonces]);   // eslint-disable-line react-hooks/exhaustive-deps -- une lecture par compte, pas à chaque rendu de l'app
  const [feuille, setFeuille] = useState(null);
  const [avert, setAvert] = useState(false);
  const conf = confirm || (async () => true);
  const lu = ds && ds.ok !== false;
  useEffect(() => { if (lu) poserDsVisible(ds.actif === true || (ds.fournisseurs || []).length > 0); }, [lu, ds]);

  const lignes = useMemo(() => (lu ? commandesFournisseur(commandes, { articles: ds.articles, suivi: ds.commandes, fournisseurs: ds.fournisseurs, etatDe, limiteDe: limiteEnvoiEbay }) : null), [lu, ds, commandes]);
  const n = lignes ? compterCommandes(lignes) : null;
  const ruptures = lu && couts && couts.ok !== false ? rupturesFournisseur(ds.articles, couts.articles) : null;
  const sous = lu && couts && couts.ok !== false && Array.isArray(annonces) ? sousLePlancher(annonces.map((a) => ({ itemId: a.itemId, sku: a.sku, price: a.price, currency: a.currency })), { articles: ds.articles, couts: couts.articles, fournisseurs: ds.fournisseurs }) : null;
  const notes = lu && lignes ? parFournisseur(ds.fournisseurs, { lignes, ruptures: ruptures || [] }) : null;
  const tres = useMemo(() => {
    if (!lignes || !couts || couts.ok === false) return null;
    const a = argent && argent.ok !== false ? argent : null;
    const versees = a && a.commandes ? new Set(Object.entries(a.commandes).filter(([, x]) => x && x.versement).map(([id]) => id)) : null;
    return tresorerie({ lignes, couts: couts.articles, versees, solde: a ? a.solde : null });
  }, [lignes, couts, argent]);
  const lesRetours = useMemo(() => {
    if (!lignes || pasSu(retours) || !Array.isArray(retours.retours)) return null;
    const parF = new Map(((ds && ds.fournisseurs) || []).map((f) => [f.id, f]));
    const out = [];
    for (const r of retours.retours) {
      for (const c of lignes.filter((x) => x.orderId === String(r.orderId || ''))) {
        const e = couts && couts.ok !== false ? couts.articles[c.article] : null;
        const saisi = (ds.retours || {})[c.cle] || null;
        const rb = r.rembourse && (!r.rembourse.currency || r.rembourse.currency === 'EUR') ? Number(r.rembourse.value) : null;
        out.push({ c, r, saisi, b: bilanRetour({ remboursementAcheteur: Number.isFinite(rb) ? rb : null, cout: e ? e.cout : null, port: e ? e.port : null, quantite: c.quantite, regle: regleRetour(parF.get(c.fournisseur)), fraisRetour: saisi ? saisi.fraisRetour : null, rembourseF: saisi ? saisi.rembourseF : null }) });
      }
    }
    return out;
  }, [lignes, retours, couts, ds]);
  const brouillons = lu ? Object.entries(ds.brouillons || {}) : [];

  if (ds === undefined) return <div className="edso" data-edso="dropshipping"><Groupe><LigneEnCours/></Groupe></div>;
  if (!lu) return <div className="edso" data-edso="dropshipping"><Groupe><LignePasSu onReessayer={relireDs}/></Groupe></div>;
  const ajouterFournisseur = () => (ds.avertiLe ? setFeuille({ sorte: 'fournisseur', fiche: null }) : setAvert(true));
  return (
    <div className="edso" data-edso="dropshipping" data-actif={ds.actif ? '1' : '0'}>
      <Groupe titre={tr('edso.ds.cmd.titre')} attrs={{ 'data-edso-bloc': 'commandes', 'data-a-passer': n ? n['a-passer'] : 'pas-su', 'data-retard': n ? n.retard : 'pas-su' }}>
        {lignes === null ? <LignePasSu/> : !lignes.filter((c) => c.etat !== 'expediee' && c.etat !== 'annulee').length && !(n && n.annuleeApres)
          ? <Rangee titre={tr(ds.fournisseurs.length ? 'edso.ds.cmd.rien' : 'edso.ds.cmd.sansFournisseur')}/>
          : lignes.filter((c) => c.etat === 'a-passer' || c.etat === 'passee' || c.annuleeApres).slice(0, 40).map((c) => (
            <Rangee key={c.cle} titre={c.titre || c.orderId} sousTitre={[c.nomFournisseur, tr('edso.ds.etat.' + (c.annuleeApres ? 'annuleeApres' : c.etat))].filter(Boolean).join(' · ')}
              valeur={c.retard ? tr('edso.ds.retard.' + c.retard) : jour(c.limite)} valeurForte={!!c.retard} fin="chevron" onClick={() => setFeuille({ sorte: 'commande', c })}
              attrs={{ 'data-edso-cmd': c.cle, 'data-etat': c.etat, 'data-retard': c.retard || '' }}/>
          ))}
      </Groupe>
      <Groupe titre={tr('edso.ds.sous.titre')} attrs={{ 'data-edso-bloc': 'plancher', 'data-n': sous ? sous.length : 'pas-su' }}>
        {sous === null ? (annonces === undefined || couts === undefined ? <LigneEnCours/> : <LignePasSu onReessayer={relireC}/>) : !sous.length ? <Rangee titre={tr('edso.ds.sous.rien')}/>
          : sous.slice(0, 30).map((x) => <Rangee key={x.itemId} titre={x.article.slice(2)} sousTitre={tr('edso.ds.sous.' + x.sorte, { base: eur(x.base), plancher: eur(x.plancher) })} valeur={eur(x.prix)} valeurForte attrs={{ 'data-edso-sous': x.itemId, 'data-sorte': x.sorte }}/>)}
      </Groupe>
      <Groupe titre={tr('edso.ds.rup.titre')} attrs={{ 'data-edso-bloc': 'ruptures', 'data-n': ruptures ? ruptures.length : 'pas-su' }}>
        {ruptures === null ? (couts === undefined ? <LigneEnCours/> : <LignePasSu onReessayer={relireC}/>) : !ruptures.length ? <Rangee titre={tr('edso.ds.rup.rien')}/>
          : ruptures.slice(0, 30).map((x) => <Rangee key={x.article} titre={x.article.slice(2)} sousTitre={((ds.fournisseurs || []).find((f) => f.id === x.fournisseur) || {}).nom || ''} valeur={x.stockLe ? jour(x.stockLe) : undefined} attrs={{ 'data-edso-rupture-art': x.article }}/>)}
      </Groupe>
      <Groupe titre={tr('edso.ds.f.titre')} attrs={{ 'data-edso-bloc': 'fournisseurs', 'data-n': (ds.fournisseurs || []).length }}>
        {(notes || []).map((x) => {
          const f = ds.fournisseurs.find((y) => y.id === x.id);
          return <Rangee key={x.id} titre={x.nom} sousTitre={tr('edso.ds.f.note', { v: x.ventes, r: x.retards, ru: x.ruptures, d: x.delaiMoyen == null ? '—' : tr('edso.ds.f.jours', { n: nombre(x.delaiMoyen) }) })} valeur={x.connues ? eur(x.benefice) : '—'} fin="chevron" onClick={() => setFeuille({ sorte: 'fournisseur', fiche: f })} attrs={{ 'data-edso-fournisseur': x.id }}/>;
        })}
        <Rangee titre={tr('edso.ds.f.ajouter')} fin="chevron" onClick={ajouterFournisseur} attrs={{ 'data-edso-ajouter-f': '' }}/>
      </Groupe>
      <Groupe titre={tr('edso.ds.r.titre')} attrs={{ 'data-edso-bloc': 'retours', 'data-n': lesRetours ? lesRetours.length : 'pas-su' }}>
        {retours === undefined ? <LigneEnCours/> : lesRetours === null ? <LignePasSu onReessayer={relireR}/> : !lesRetours.length ? <Rangee titre={tr('edso.ds.r.rien')}/>
          : lesRetours.map((x) => <Rangee key={x.c.cle + x.r.returnId} titre={x.c.titre || x.c.orderId}
            sousTitre={x.b.aCharge != null ? tr(x.b.provisoire ? 'edso.ds.r.provisoire' : 'edso.ds.r.reel', { qui: x.b.qui ? tr('edso.ds.paye.' + x.b.qui) : '—' }) : tr('edso.ds.r.manque.' + x.b.raison)}
            valeur={eur(x.b.aCharge)} fin="chevron" onClick={() => setFeuille({ sorte: 'retour', x })} attrs={{ 'data-edso-retour': x.c.cle, 'data-a-charge': x.b.aCharge == null ? '—' : String(x.b.aCharge), 'data-raison': x.b.raison }}/>)}
      </Groupe>
      <Groupe titre={tr('edso.ds.t.titre')} attrs={{ 'data-edso-bloc': 'tresorerie' }}>
        {tres === null ? (couts === undefined ? <LigneEnCours/> : <LignePasSu onReessayer={() => { relireC(); relireA(); }}/>) : <>
          <Rangee titre={tr(tres.partiel ? 'edso.ds.t.avancePartiel' : 'edso.ds.t.avance', { n: tres.connues, total: tres.total })} sousTitre={tres.versesSu ? '' : tr('edso.ds.t.versesPasSu')} valeur={eur(tres.avance)} valeurForte attrs={{ 'data-edso-avance': tres.avance == null ? '—' : String(tres.avance), 'data-connues': tres.connues, 'data-sur': tres.total }}/>
          <Rangee titre={tr('edso.ds.t.chezEbay')} sousTitre={tres.raisonEbay ? tr('edso.ds.t.r.' + tres.raisonEbay) : ''} valeur={argent === undefined ? '…' : eur(tres.chezEbay)} attrs={{ 'data-edso-chez-ebay': tres.chezEbay == null ? '—' : String(tres.chezEbay) }}/>
          <Rangee titre={tr('edso.ds.t.ecart')} valeur={eur(tres.ecart)} attrs={{ 'data-edso-ecart': tres.ecart == null ? '—' : String(tres.ecart) }}/>
        </>}
      </Groupe>
      <Groupe titre={tr('edso.ds.cat.groupe')} attrs={{ 'data-edso-bloc': 'brouillons', 'data-n': brouillons.length }}>
        {brouillons.slice(0, 20).map(([k, b]) => <Rangee key={k} titre={b.titre} sousTitre={k.slice(2)} valeur={eur(b.cout)} attrs={{ 'data-edso-brouillon': k }}/>)}
        {brouillons.length > 20 ? <Rangee titre={tr('edso.ds.cat.plus', { n: brouillons.length - 20 })}/> : null}
        <Rangee titre={tr('edso.ds.cat.importer')} fin="chevron" onClick={() => setFeuille({ sorte: 'catalogue' })} attrs={{ 'data-edso-importer': '' }}/>
        {brouillons.length ? <Rangee titre={tr('edso.ds.cat.publier')} fin="chevron" onClick={() => onSection && onSection('publier')} attrs={{ 'data-edso-vers-publier': '' }}/> : null}
      </Groupe>
      <Pourquoi>{tr('edso.ds.refuse')}</Pourquoi>
      {avert ? <AvertissementDs onFermer={() => setAvert(false)} onAccepter={() => { setAvert(false); setFeuille({ sorte: 'fournisseur', fiche: null }); }}/> : null}
      {feuille && feuille.sorte === 'fournisseur' ? <FeuilleFournisseur compte={compte} headers={headers} fiche={feuille.fiche} onRangee={poserDs} onFermer={() => setFeuille(null)}/> : null}
      {feuille && feuille.sorte === 'commande' ? <FeuilleCommande compte={compte} headers={headers} c={feuille.c} confirm={conf} onRangee={poserDs} onFermer={() => setFeuille(null)}/> : null}
      {feuille && feuille.sorte === 'retour' ? <FeuilleRetour compte={compte} headers={headers} x={feuille.x} onRangee={poserDs} onFermer={() => setFeuille(null)}/> : null}
      {feuille && feuille.sorte === 'catalogue' ? <FeuilleCatalogue compte={compte} headers={headers} ds={ds} annonces={annonces} confirm={conf} onRangee={poserDs} onFermer={() => setFeuille(null)}/> : null}
    </div>
  );
}
