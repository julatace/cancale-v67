// ════════════════════════════════════════════════════════════════════════════
//  src/ebay/EbayComplet.jsx — eBay → « Stock et outils » (22 déc. 2026, lot ebay-complet ; Julien a validé la liste)
// ════════════════════════════════════════════════════════════════════════════
//  Ce qui manquait pour ne plus ouvrir Seller Hub, pensé pour les gros volumes (dropshipping compris) :
//   · Stock : vendus par jour, stock restant, rupture ESTIMÉE (marquée « estimé », jamais une date sûre) ;
//   · Modifier en masse : CSV collé ou importé ⇒ lots de 80 (la borne de la route), pause entre deux, arrêt au premier
//     quota d'eBay, bilan (fait · refusé par eBay avec SA raison · pas envoyé) ; export CSV paginé ;
//   · Niveau vendeur : l'alerte AVANT de le perdre (niveau projeté d'eBay, mesure proche de son seuil) ;
//   · Pub : SON plafond de dépense du mois (aucune sponsorisation sans lui) et les conseils d'eBay, dits comme tels ;
//   · Frais par mois ; seconde chance ; envoi en plusieurs colis ; paiement groupé ; boutique ; catalogue eBay.
//  Props : appel(corps) ⇒ { code, j } (la route /api/ebay), corpsCompte() ⇒ { compte… }, confirmer(opts) ⇒ bool.
//  Tout texte par tr() (ecomp.*). Règles pures : src/ebay/complet.js. Route : api/_lib/ebay-complet.js.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Groupe, Rangee, Bouton, Champ, Segmente, Pourquoi, Faits, Fait, TIRET } from '../natif/index.js';
import { tr, monnaie, date as dateTr, nombre as nombreTr } from '../i18n/index.js';
import { lireCsv, versCsv, enLots, bilanLots, page, fraisParSorte, moisRecents, PAUSE_MS, PAR_PAGE, RAISONS_MASSE } from './complet.js';
import { useSommesEtat } from '../abonnement/ChiffreFerme.jsx';
import { RangeeVerrou } from '../abonnement/ProposerOffre.jsx';
import './espace-ebay.css';
let _idColis = 0;
const nouvelIdColis = () => 'colis-' + (++_idColis);

const eurC = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : TIRET);
const jourTxt = (iso) => (iso && Number.isFinite(Date.parse(iso)) ? dateTr(Date.parse(iso), { day: 'numeric', month: 'short', year: 'numeric' }) : TIRET);
const nb = (n) => (Number.isFinite(n) ? nombreTr(n) : TIRET);   // (24 déc.) la langue de l'écran
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const raisonTxt = (r) => tr('ecomp.raison.' + (RAISONS_MASSE.includes(r) ? r : 'autre'));
const erreurDe = (j) => (j && j.reason === 'scope' ? tr('ecomp.scope') : j && j.reason === 'quota' ? tr('ecomp.quota') : tr('ecomp.panne'));

// Une liste longue, par pages (jamais 10 000 rangées dans le DOM).
function Pages({ liste, rendre, cle }) {
  const [n, setN] = React.useState(0);
  const p = page(liste, n, PAR_PAGE);
  return (
    <>
      {p.items.map(rendre)}
      {p.pages > 1 ? <Rangee titre={tr('ecomp.page', { p: p.page + 1, n: p.pages })} attrs={{ 'data-ecomp-pages': cle }}
        pied={<><Bouton variante="texte" indisponible={p.page === 0} onClick={() => setN(p.page - 1)}>{tr('ecomp.precedent')}</Bouton>
          <Bouton variante="texte" indisponible={p.page >= p.pages - 1} onClick={() => setN(p.page + 1)}>{tr('ecomp.suivant')}</Bouton></>}/> : null}
    </>
  );
}

// ── STOCK ET RUPTURE ─────────────────────────────────────────────────────────
function Stock({ appel, corpsCompte }) {
  const [jours, setJours] = React.useState(30);
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => { let stop = false; setLu(undefined); (async () => { const { j } = await appel({ action: 'vitesse', jours, ...corpsCompte() }); if (!stop) setLu(j && j.ok ? j : null); })(); return () => { stop = true; }; }, [appel, corpsCompte, jours]);
  const l = lu && Array.isArray(lu.articles) ? lu.articles : [];
  return (
    <Groupe titre={tr('ecomp.stock.titre')} pied={lu ? tr('ecomp.stock.pied', { j: jours }) : ''} attrs={{ 'data-ecomp': 'stock', 'data-ecomp-etat': lu === undefined ? 'lecture' : lu === null ? 'pas-su' : String(l.length) }}>
      <div className="ecomp-seg"><Segmente libelle={tr('ecomp.stock.periode')} valeur={jours} onChange={setJours} options={[7, 30, 90].map((d) => ({ cle: d, libelle: tr('ecomp.jours', { n: d }) }))}/></div>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lu === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.stock.pasSu')}/> : !l.length ? <Rangee titre={tr('ecomp.stock.aucun')}/> :
        <Pages cle="stock" liste={l} rendre={(a) => (
          <Rangee key={a.cle} titre={a.titre || a.cle} sousTitre={tr('ecomp.stock.ligne', { v: nb(a.vendus), r: a.restant == null ? TIRET : nb(a.restant) }) + (a.parJour != null ? ' · ' + tr('ecomp.stock.parJour', { n: String(a.parJour).replace('.', ',') }) : '')}
            valeur={a.ruptureLe ? jourTxt(a.ruptureLe) : TIRET} detailValeur={a.ruptureLe ? tr('ecomp.estime') : a.raison ? tr('ecomp.stock.r.' + a.raison) : ''}
            attrs={{ 'data-ecomp-article': a.cle, 'data-ecomp-estime': a.ruptureLe ? 'oui' : 'non' }}/>)}/>}
      <Pourquoi>{tr('ecomp.stock.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── MODIFIER EN MASSE (CSV) ET EXPORTER ──────────────────────────────────────
function Masse({ appel, corpsCompte, confirmer }) {
  const [texte, setTexte] = React.useState('');
  const [suivi, setSuivi] = React.useState(null);     // null · { lot, lots, faits… } en cours · { fin, bilan, refus, exclues }
  const [exp, setExp] = React.useState(false);   // false au repos · undefined en cours · null pas su · nombre exporté
  const stop = React.useRef(false);
  const csv = texte.trim() ? lireCsv(texte) : null;
  const lots = csv && csv.lignes ? enLots(csv.lignes) : [];
  const charger = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => setTexte(String(r.result || '')); r.readAsText(f); };
  const appliquer = async () => {
    if (!lots.length) return;
    const ok = await confirmer({ titre: tr('ecomp.masse.confirmer', { n: nb(csv.lignes.length) }), texte: tr('ecomp.masse.confirmerTexte', { l: lots.length }), oui: tr('ecomp.masse.appliquer') });
    if (!ok) return;
    stop.current = false;
    const resultats = [], exclues = [];
    let arret = '';
    for (let i = 0; i < lots.length; i++) {
      if (stop.current) { arret = 'stop'; break; }
      setSuivi({ lot: i + 1, lots: lots.length, faits: resultats.filter((x) => x.fait === true).length });
      const { j } = await appel({ action: 'masseappliquer', lignes: lots[i], confirme: true, ...corpsCompte() });
      if (!j || !j.ok) { arret = j && j.reason === 'quota' ? 'quota' : 'panne'; break; }
      resultats.push(...j.resultats); exclues.push(...j.exclues);
      if (j.quota) { arret = 'quota'; break; }
      if (j.incertain) { arret = 'incertain'; break; }
      if (i < lots.length - 1) await attendre(PAUSE_MS);
    }
    setSuivi({ fin: true, arret, bilan: bilanLots(resultats, csv.lignes.length - exclues.length), exclues, refus: resultats.filter((x) => x.fait === false && x.raison !== 'quota') });
  };
  const exporter = async () => {
    setExp(undefined);
    const items = [];
    for (let p = 0; p < 1000; p++) {
      const { j } = await appel({ action: 'exporter', page: p, ...corpsCompte() });
      if (!j || !j.ok) { setExp(null); return; }
      items.push(...j.items);
      if (!j.suite) break;
    }
    try {
      const url = URL.createObjectURL(new Blob([versCsv(items, ['itemId', 'sku', tr('ecomp.col.titre'), tr('ecomp.col.prix'), tr('ecomp.col.devise'), tr('ecomp.col.quantite'), tr('ecomp.col.vendus'), 'url'])], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'annonces-ebay.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (_) {}
    setExp(items.length);
  };
  const s = suivi;
  return (
    <Groupe titre={tr('ecomp.masse.titre')} attrs={{ 'data-ecomp': 'masse' }}>
      <Rangee titre={tr('ecomp.export.titre')} sousTitre={exp === undefined ? tr('ecomp.lecture') : exp === null ? tr('ecomp.panne') : Number.isInteger(exp) ? tr('ecomp.export.fait', { n: nb(exp) }) : tr('ecomp.export.sous')}
        pied={<Bouton variante="texte" chargement={exp === undefined} onClick={exporter} attrs={{ 'data-ecomp-exporter': '' }}>{tr('ecomp.export.bouton')}</Bouton>}/>
      <label className="ecomp-csv">
        <span className="ecomp-csv-lib">{tr('ecomp.masse.coller')}</span>
        <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={5} spellCheck={false} placeholder={tr('ecomp.masse.exemple')} data-ecomp-csv=""/>
      </label>
      <label className="ecomp-fichier"><input type="file" accept=".csv,text/csv,text/plain" onChange={charger} data-ecomp-fichier=""/><span>{tr('ecomp.masse.fichier')}</span></label>
      {csv && csv.erreur ? <Rangee titre={tr('ecomp.masse.e.' + csv.erreur)} attrs={{ 'data-ecomp-csv-erreur': csv.erreur }}/> : null}
      {csv && csv.lignes ? <Rangee titre={tr('ecomp.masse.lu', { n: nb(csv.lignes.length) })} sousTitre={(csv.illisibles.length ? tr('ecomp.masse.illisibles', { n: csv.illisibles.length, l: csv.illisibles.slice(0, 5).join(', ') }) + ' · ' : '') + tr('ecomp.masse.lots', { n: lots.length })}
        attrs={{ 'data-ecomp-lignes': String(csv.lignes.length), 'data-ecomp-lots': String(lots.length) }}
        pied={s && !s.fin ? <Bouton variante="texte" onClick={() => { stop.current = true; }}>{tr('ecomp.masse.arreter')}</Bouton>
          : <Bouton variante="teinte" indisponible={!lots.length} onClick={appliquer} attrs={{ 'data-ecomp-appliquer': '' }}>{tr('ecomp.masse.appliquer')}</Bouton>}/> : null}
      {s && !s.fin ? <Rangee titre={tr('ecomp.masse.enCours', { i: s.lot, n: s.lots })} sousTitre={tr('ecomp.masse.faitsDeja', { n: nb(s.faits) })} attrs={{ 'data-ecomp-progres': `${s.lot}/${s.lots}` }}/> : null}
      {s && s.fin ? <>
        <Faits colonnes={3}>
          <Fait libelle={tr('ecomp.masse.faits')} valeur={nb(s.bilan.faits)}/>
          <Fait libelle={tr('ecomp.masse.refuses')} valeur={nb(s.bilan.refuses + s.exclues.length)}/>
          <Fait libelle={tr('ecomp.masse.pasEnvoyes')} valeur={nb(s.bilan.pasEnvoyes)}/>
        </Faits>
        {s.arret ? <Rangee titre={tr('ecomp.masse.arret.' + s.arret)} attrs={{ 'data-ecomp-arret': s.arret }}/> : null}
        <Pages cle="refus" liste={[...s.exclues.map((x) => ({ ...x, texte: raisonTxt(x.raison) + (x.plancherC ? ' (' + eurC(x.plancherC) + ')' : '') })), ...s.refus.map((x) => ({ ...x, texte: x.erreur || tr('ecomp.raison.autre') }))]}
          rendre={(x, i) => <Rangee key={x.itemId + ':' + i} titre={x.itemId} sousTitre={x.texte} sousLignes={2} attrs={{ 'data-ecomp-refus': x.raison || 'ebay' }}/>}/>
      </> : null}
      <Pourquoi>{tr('ecomp.masse.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── NIVEAU VENDEUR ───────────────────────────────────────────────────────────
const NIVEAUX = { TOP_RATED: 'top', ABOVE_STANDARD: 'au', BELOW_STANDARD: 'sous' };
function Niveau({ appel, corpsCompte }) {
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => { let stop = false; (async () => { const { j } = await appel({ action: 'niveaualerte', ...corpsCompte() }); if (!stop) setLu(j && j.ok ? j.alerte : j || null); })(); return () => { stop = true; }; }, [appel, corpsCompte]);
  const a = lu && lu.niveau ? lu : null;
  return (
    <Groupe titre={tr('ecomp.niveau.titre')} attrs={{ 'data-ecomp': 'niveau', 'data-ecomp-perte': a ? String(a.perte) : 'pas-su' }}>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : !a ? <Rangee titre={TIRET} sousTitre={erreurDe(lu)}/> : <>
        <Rangee titre={tr('ecomp.niveau.' + (NIVEAUX[a.niveau] || 'au'))} sousTitre={a.perte ? tr('ecomp.niveau.perte', { n: tr('ecomp.niveau.' + (NIVEAUX[a.projete] || 'au')) }) : a.proches.length ? tr('ecomp.niveau.proche') : tr('ecomp.niveau.ok')}
          ton={a.perte || a.proches.length ? 'geste' : 'neutre'} attrs={{ 'data-ecomp-niveau': a.niveau }}/>
        {a.proches.map((m) => <Rangee key={m.cle || m.nom} titre={m.nom || m.cle} valeur={String(m.valeur).replace('.', ',') + ' %'} detailValeur={tr('ecomp.niveau.seuil', { s: String(m.seuil).replace('.', ',') })} attrs={{ 'data-ecomp-mesure': m.cle }}/>)}
      </>}
      <Pourquoi>{tr('ecomp.niveau.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── PUB : PLAFOND DU MOIS ET CONSEILS D'EBAY ─────────────────────────────────
function Pub({ appel, corpsCompte, confirmer }) {
  const [b, setB] = React.useState(undefined);
  const [saisie, setSaisie] = React.useState('');
  const [conseils, setConseils] = React.useState(false);
  const relire = React.useCallback(async () => { const { j } = await appel({ action: 'pubbudgetlire', ...corpsCompte() }); setB(j && j.ok ? j : null); }, [appel, corpsCompte]);
  React.useEffect(() => { relire(); }, [relire]);
  const poser = async () => {
    const v = String(saisie).replace(',', '.').trim(); if (!/^\d+(\.\d{1,2})?$/.test(v)) return;
    if (!(await confirmer({ titre: tr('ecomp.pub.confirmer', { m: monnaie(Number(v), 'EUR') }), oui: tr('ecomp.pub.poser') }))) return;
    await appel({ action: 'pubbudgetregler', plafond: v, confirme: true, ...corpsCompte() }); setSaisie(''); relire();
  };
  const lireConseils = async () => {
    setConseils(undefined);
    const { j } = await appel({ action: 'exporter', page: 0, ...corpsCompte() });
    const ids = j && j.ok ? j.items.map((x) => x.itemId).slice(0, 500) : [];
    if (!ids.length) { setConseils(j && j.ok ? [] : null); return; }
    const r = await appel({ action: 'conseilslire', itemIds: ids, ...corpsCompte() });
    const titres = new Map(j.items.map((x) => [x.itemId, x.titre]));
    setConseils(r.j && r.j.ok ? r.j.conseils.filter((c) => c.sponsoriser).map((c) => ({ ...c, titre: titres.get(c.itemId) || c.itemId })) : null);
  };
  return (
    <Groupe titre={tr('ecomp.pub.titre')} attrs={{ 'data-ecomp': 'pub', 'data-ecomp-plafond': b && Number.isInteger(b.plafondC) ? String(b.plafondC) : 'aucun' }}>
      {b === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : b === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.panne')}/> :
        <Faits colonnes={2}>
          <Fait libelle={tr('ecomp.pub.depense')} valeur={b.depenseC == null ? TIRET : (b.complet ? '' : tr('ecomp.auMoins') + ' ') + eurC(b.depenseC)}/>
          <Fait libelle={tr('ecomp.pub.plafond')} valeur={Number.isInteger(b.plafondC) ? eurC(b.plafondC) : TIRET} detail={Number.isInteger(b.plafondC) ? '' : tr('ecomp.pub.aucun')}/>
        </Faits>}
      {b && b.refus ? <Rangee titre={tr('ecomp.pub.refus.' + b.refus)} ton="geste" attrs={{ 'data-ecomp-pub-refus': b.refus }}/> : null}
      <Champ libelle={tr('ecomp.pub.nouveau')} valeur={saisie} onChange={setSaisie} inputMode="decimal" suffixe="€" attrs={{ 'data-ecomp-plafond-saisie': '' }}/>
      <Rangee titre={tr('ecomp.pub.poser')} onClick={poser} indisponible={!/^\d+([.,]\d{1,2})?$/.test(String(saisie).trim())} raison={tr('ecomp.pub.montant')} attrs={{ 'data-ecomp-poser': '' }}/>
      <Rangee titre={tr('ecomp.conseils.titre')} sousTitre={tr('ecomp.conseils.sous')} onClick={lireConseils} attrs={{ 'data-ecomp-conseils': '' }}/>
      {conseils === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : conseils === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.conseils.pasSu')}/> : Array.isArray(conseils) && !conseils.length ? <Rangee titre={tr('ecomp.conseils.aucun')}/> : null}
      {Array.isArray(conseils) && conseils.length ? <Pages cle="conseils" liste={conseils} rendre={(c) => <Rangee key={c.itemId} titre={c.titre} valeur={c.tauxTendance == null ? TIRET : String(c.tauxTendance).replace('.', ',') + ' %'} detailValeur={tr('ecomp.conseils.taux')} attrs={{ 'data-ecomp-conseil': c.itemId }}/>}/> : null}
      <Pourquoi>{tr('ecomp.pub.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── FRAIS PAR MOIS ───────────────────────────────────────────────────────────
function Frais({ appel, corpsCompte }) {
  // (1er janv. 2027) Les frais du mois ADDITIONNÉS sont une somme : hors de son offre, rien n'est demandé ni calculé, la rangée au cadenas.
  const sommes = useSommesEtat();
  const mois = React.useMemo(() => moisRecents(Date.now(), 6), []);
  const [m, setM] = React.useState(mois[0]);
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => { let stop = false; setLu(undefined); if (sommes !== true) return undefined; (async () => { const { j } = await appel({ action: 'fraisventes', mois: m, ...corpsCompte() }); if (!stop) setLu(j && j.ok ? { ...fraisParSorte(j.lignes), complet: j.complet !== false && fraisParSorte(j.lignes).complet } : j || null); })(); return () => { stop = true; }; }, [appel, corpsCompte, m, sommes]);
  if (sommes === false) return <Groupe attrs={{ 'data-ecomp': 'frais', 'data-ecomp-frais': 'ferme' }}><RangeeVerrou raison="calculs" titre={tr('ecomp.frais.titre')}/></Groupe>;
  const f = lu && Number.isInteger(lu.total) ? lu : null;
  const v = (c) => (f ? (f.complet ? '' : tr('ecomp.auMoins') + ' ') + eurC(c) : TIRET);
  return (
    <Groupe titre={tr('ecomp.frais.titre')} pied={f && f.ecartees ? tr('ecomp.frais.ecartees', { n: f.ecartees }) : ''} attrs={{ 'data-ecomp': 'frais', 'data-ecomp-mois': m }}>
      <div className="ecomp-seg"><Segmente libelle={tr('ecomp.frais.mois')} valeur={m} onChange={setM} options={mois.slice(0, 4).map((x) => ({ cle: x, libelle: dateTr(Date.parse(x + '-15T12:00:00Z'), { month: 'short' }) }))}/></div>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : !f ? <Rangee titre={TIRET} sousTitre={erreurDe(lu)}/> :
        <Faits colonnes={2}>
          <Fait libelle={tr('ecomp.frais.total')} valeur={v(f.total)}/>
          <Fait libelle={tr('ecomp.frais.fvf')} valeur={v(f.fvf)}/>
          <Fait libelle={tr('ecomp.frais.fixe')} valeur={v(f.fixe)}/>
          <Fait libelle={tr('ecomp.frais.pub')} valeur={v(f.pub)}/>
          <Fait libelle={tr('ecomp.frais.autres')} valeur={v(f.autres)}/>
          <Fait libelle={tr('ecomp.frais.ventes')} valeur={nb(f.ventes)}/>
        </Faits>}
    </Groupe>
  );
}

// ── SECONDE CHANCE ───────────────────────────────────────────────────────────
function SecondeChance({ appel, corpsCompte, confirmer }) {
  const [id, setId] = React.useState('');
  const [lu, setLu] = React.useState(null);
  const [duree, setDuree] = React.useState(3);
  const [msg, setMsg] = React.useState('');
  const lire = async () => { setMsg(''); setLu(undefined); const { j } = await appel({ action: 'secondechancelire', itemId: id.trim(), ...corpsCompte() }); setLu(j && j.ok ? j : j || false); };
  const offrir = async (e) => {
    if (!(await confirmer({ titre: tr('ecomp.sc.confirmer', { p: e.pseudo, m: eurC(e.offreMaxC) }), texte: tr('ecomp.sc.confirmerTexte', { j: duree }), oui: tr('ecomp.sc.offrir') }))) return;
    const { j } = await appel({ action: 'secondechanceoffrir', itemId: id.trim(), pseudo: e.pseudo, duree, confirme: true, ...corpsCompte() });
    setMsg(j && j.ok && j.fait ? tr('ecomp.sc.fait') : (j && j.error) || tr('ecomp.panne'));
  };
  const l = lu && Array.isArray(lu.encherisseurs) ? lu.encherisseurs : [];
  const sous = (e) => lu && Number.isInteger(lu.plancherC) && Number.isInteger(e.offreMaxC) && e.offreMaxC < lu.plancherC;
  return (
    <Groupe titre={tr('ecomp.sc.titre')} attrs={{ 'data-ecomp': 'seconde-chance' }}>
      <Champ libelle={tr('ecomp.sc.annonce')} valeur={id} onChange={setId} inputMode="numeric" attrs={{ 'data-ecomp-sc-id': '' }}/>
      <Rangee titre={tr('ecomp.sc.lire')} onClick={lire} indisponible={!/^\d{6,19}$/.test(id.trim())} raison={tr('ecomp.sc.annonceManque')}/>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lu && !lu.ok ? <Rangee titre={TIRET} sousTitre={(lu && lu.error) || tr('ecomp.panne')}/> : null}
      {l.length ? <div className="ecomp-seg"><Segmente libelle={tr('ecomp.sc.duree')} valeur={duree} onChange={setDuree} options={[1, 3, 5, 7].map((d) => ({ cle: d, libelle: tr('ecomp.jours', { n: d }) }))}/></div> : null}
      {l.map((e) => <Rangee key={e.pseudo} titre={e.pseudo} valeur={eurC(e.offreMaxC)} detailValeur={sous(e) ? tr('ecomp.sc.sousPlancher') : ''}
        pied={<Bouton variante="texte" indisponible={sous(e) || lu.plancherC == null} raison={lu.plancherC == null ? tr('ecomp.sc.sansPlancher') : tr('ecomp.sc.sousPlancher')} onClick={() => offrir(e)}>{tr('ecomp.sc.offrir')}</Bouton>}
        attrs={{ 'data-ecomp-encherisseur': e.pseudo }}/>)}
      {msg ? <Rangee titre={msg}/> : null}
      <Pourquoi>{tr('ecomp.sc.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── ENVOI EN PLUSIEURS COLIS ─────────────────────────────────────────────────
function Colis({ appel, corpsCompte, confirmer }) {
  const [cmd, setCmd] = React.useState('');
  const [lignes, setLignes] = React.useState('rien');   // 'rien' pas demandé · undefined en cours · null pas su · [...]
  const [colis, setColis] = React.useState([]);   // (24 déc.) chaque colis a SON id (clé React stable, jamais l'index)
  const [msg, setMsg] = React.useState('');
  const lire = async () => {
    setMsg(''); setLignes(undefined);
    const { j } = await appel({ action: 'commande', orderId: cmd.trim(), ...corpsCompte() });
    const li = j && j.ok && j.order && Array.isArray(j.order.lineItems) ? j.order.lineItems.map((l) => ({ id: String(l.lineItemId), titre: String(l.title || l.lineItemId), q: Number(l.quantity) || 1 })) : null;
    setLignes(li); setColis(li ? [0, 1].map(() => ({ id: nouvelIdColis(), suivi: '', transporteur: '', q: {} })) : []);
  };
  const maj = (i, f) => setColis((c) => c.map((x, k) => (k === i ? f(x) : x)));
  const envoyer = async () => {
    if (!(await confirmer({ titre: tr('ecomp.colis.confirmer', { n: colis.length }), oui: tr('ecomp.colis.envoyer') }))) return;
    const corps = colis.map((c) => ({ suivi: c.suivi, transporteur: c.transporteur, lignes: Object.entries(c.q).filter(([, q]) => Number(q) > 0).map(([lineItemId, q]) => ({ lineItemId, quantite: Number(q) })) }));
    const { j } = await appel({ action: 'colismultiples', orderId: cmd.trim(), colis: corps, confirme: true, ...corpsCompte() });
    setMsg(j && j.ok ? (j.tous ? tr('ecomp.colis.fait') : tr('ecomp.colis.partiel')) : (j && j.error) || tr('ecomp.panne'));
  };
  return (
    <Groupe titre={tr('ecomp.colis.titre')} attrs={{ 'data-ecomp': 'colis' }}>
      <Champ libelle={tr('ecomp.colis.commande')} valeur={cmd} onChange={setCmd} attrs={{ 'data-ecomp-commande': '' }}/>
      <Rangee titre={tr('ecomp.colis.lire')} onClick={lire} indisponible={cmd.trim().length < 6} raison={tr('ecomp.colis.commandeManque')}/>
      {lignes === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lignes === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.colis.pasSu')}/> : null}
      {Array.isArray(lignes) ? colis.map((c, i) => (
        <div key={c.id} className="ecomp-colis" data-ecomp-colis={i + 1}>
          <Rangee titre={tr('ecomp.colis.n', { n: i + 1 })}/>
          <Champ libelle={tr('ecomp.colis.suivi')} valeur={c.suivi} onChange={(v) => maj(i, (x) => ({ ...x, suivi: v }))}/>
          <Champ libelle={tr('ecomp.colis.transporteur')} valeur={c.transporteur} onChange={(v) => maj(i, (x) => ({ ...x, transporteur: v }))}/>
          {lignes.map((l) => <Champ key={l.id} libelle={tr('ecomp.colis.quantite', { t: l.titre.slice(0, 40), n: l.q })} valeur={c.q[l.id] || ''} inputMode="numeric" onChange={(v) => maj(i, (x) => ({ ...x, q: { ...x.q, [l.id]: v.replace(/\D/g, '') } }))}/>)}
        </div>)) : null}
      {Array.isArray(lignes) ? <Rangee titre={tr('ecomp.colis.ajouter')} onClick={() => setColis((c) => [...c, { id: nouvelIdColis(), suivi: '', transporteur: '', q: {} }])}
        pied={<Bouton variante="teinte" onClick={envoyer} attrs={{ 'data-ecomp-colis-envoyer': '' }}>{tr('ecomp.colis.envoyer')}</Bouton>}/> : null}
      {msg ? <Rangee titre={msg}/> : null}
    </Groupe>
  );
}

// ── PAIEMENT GROUPÉ ──────────────────────────────────────────────────────────
function PortCombine({ appel, corpsCompte, confirmer }) {
  const [lu, setLu] = React.useState(undefined);
  const relire = React.useCallback(async () => { const { j } = await appel({ action: 'portcombinelire', ...corpsCompte() }); setLu(j && j.ok ? j : null); }, [appel, corpsCompte]);
  React.useEffect(() => { relire(); }, [relire]);
  const regler = async (groupe) => {
    if (!(await confirmer({ titre: groupe ? tr('ecomp.port.oui') : tr('ecomp.port.non'), oui: tr('ecomp.port.enregistrer') }))) return;
    await appel({ action: 'portcombineregler', groupe, confirme: true, ...corpsCompte() }); relire();
  };
  return (
    <Groupe titre={tr('ecomp.port.titre')} attrs={{ 'data-ecomp': 'port', 'data-ecomp-groupe': lu ? String(lu.groupe) : 'pas-su' }}>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lu === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.panne')}/> : <>
        <Rangee titre={lu.groupe ? tr('ecomp.port.actif', { j: lu.duree || TIRET }) : tr('ecomp.port.inactif')} sousTitre={lu.groupe ? tr('ecomp.port.duree') : ''}/>
        <div className="ecomp-seg"><Segmente libelle={tr('ecomp.port.choix')} valeur={lu.groupe ? 1 : 0} onChange={(v) => { if ((v === 1) !== !!lu.groupe) regler(v === 1); }}
          options={[{ cle: 0, libelle: tr('ecomp.port.aucun') }, { cle: 1, libelle: tr('ecomp.port.accepter') }]}/></div>
      </>}
      <Pourquoi>{tr('ecomp.port.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── BOUTIQUE ET CATALOGUE ────────────────────────────────────────────────────
function Boutique({ appel, corpsCompte }) {
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => { let stop = false; (async () => { const { j } = await appel({ action: 'boutiquelire', ...corpsCompte() }); if (!stop) setLu(j && j.ok ? j : null); })(); return () => { stop = true; }; }, [appel, corpsCompte]);
  return (
    <Groupe titre={tr('ecomp.boutique.titre')} attrs={{ 'data-ecomp': 'boutique', 'data-ecomp-boutique': lu ? String(lu.boutique) : 'pas-su' }}>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lu === null ? <Rangee titre={TIRET} sousTitre={tr('ecomp.panne')}/> : lu.droit === false ? <Rangee titre={TIRET} sousTitre={tr('ecomp.boutique.droit')} attrs={{ 'data-ecomp-boutique-droit': 'non' }}/> : !lu.boutique ? <Rangee titre={tr('ecomp.boutique.aucune')}/> : <>
        <Rangee titre={lu.nom || TIRET} sousTitre={lu.abonnement ? tr('ecomp.boutique.abonnement', { a: lu.abonnement }) : ''} href={lu.url || ''} fin={lu.url ? 'chevron' : null}/>
        <Rangee titre={tr('ecomp.boutique.categories')} valeur={Array.isArray(lu.categories) ? nb(lu.categories.length) : TIRET}/>
      </>}
    </Groupe>
  );
}
function Catalogue({ appel, corpsCompte }) {
  const [q, setQ] = React.useState('');
  const [lu, setLu] = React.useState(null);
  const chercher = async () => { setLu(undefined); const { j } = await appel({ action: 'cataloguechercher', q: q.trim(), ...corpsCompte() }); setLu(j && j.ok ? j : false); };
  return (
    <Groupe titre={tr('ecomp.catalogue.titre')} attrs={{ 'data-ecomp': 'catalogue', 'data-ecomp-acces': lu ? lu.acces : '' }}>
      <Champ libelle={tr('ecomp.catalogue.modele')} valeur={q} onChange={setQ} attrs={{ 'data-ecomp-catalogue-q': '' }}/>
      <Rangee titre={tr('ecomp.catalogue.chercher')} onClick={chercher} indisponible={q.trim().length < 2} raison={tr('ecomp.catalogue.manque')}/>
      {lu === undefined ? <Rangee titre={tr('ecomp.lecture')}/> : lu === false ? <Rangee titre={TIRET} sousTitre={tr('ecomp.panne')}/> : lu && lu.acces === 'restreint' ? <Rangee titre={tr('ecomp.catalogue.restreint')} sousTitre={tr('ecomp.catalogue.restreintSous')} sousLignes={2}/> : null}
      {lu && Array.isArray(lu.produits) ? (lu.produits.length ? lu.produits.map((p) => <Rangee key={p.epid} titre={p.titre} sousTitre={p.aspects.slice(0, 3).map((a) => a.nom + ' : ' + a.valeurs.join(', ')).join(' · ')} detailValeur={'ePID ' + p.epid} attrs={{ 'data-ecomp-produit': p.epid }}/>) : <Rangee titre={tr('ecomp.catalogue.aucun')}/>) : null}
      <Pourquoi>{tr('ecomp.catalogue.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

export default function EbayComplet({ appel, corpsCompte = () => ({}), confirmer }) {
  // Une fonction STABLE (l'hôte la recrée à chaque rendu ; le compte change ⇒ l'hôte remonte l'écran par sa `key`).
  const ref = React.useRef(corpsCompte); ref.current = corpsCompte;
  const cc = React.useCallback(() => (ref.current ? ref.current() : {}), []);
  const refA = React.useRef(appel); refA.current = appel;
  const ap = React.useCallback((c) => refA.current(c), []);
  // La confirmation de l'app (askConfirm) parle `title` / `desc` / `ok` : traduit une fois ici. Sans elle, rien ne part.
  const refC = React.useRef(confirmer); refC.current = confirmer;
  const conf = React.useCallback(async ({ titre, texte, oui }) => (refC.current ? !!(await refC.current({ title: titre, desc: texte || '', ok: oui })) : false), []);
  const p = { appel: ap, corpsCompte: cc, confirmer: conf };
  return (
    <div className="ecomp" data-ebay-complet="">
      <Stock {...p}/>
      <Masse {...p}/>
      <Niveau {...p}/>
      <Pub {...p}/>
      <Frais {...p}/>
      <SecondeChance {...p}/>
      <Colis {...p}/>
      <PortCombine {...p}/>
      <Boutique {...p}/>
      <Catalogue {...p}/>
    </div>
  );
}
