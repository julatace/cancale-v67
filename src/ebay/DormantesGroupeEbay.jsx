// ════════════════════════════════════════════════════════════════════════════
//  eBAY › QUI DORMENT · MODIFIER PLUSIEURS (9 déc. 2026, lot ebay-dormantes-groupe)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Vas-y fais tout » (Nifty, Vendoo, List Perfectly). Deux vues, par compte eBay :
//   · vue « dormantes » : ses annonces en ligne sans vente depuis N jours (30 par défaut), observateurs et vues à côté
//     quand eBay les dit ; SES cases puis SON toucher ⇒ confirmation (nouvelle annonce, observateurs perdus) ⇒ chaque
//     annonce terminée puis remise en vente telle quelle (même fiche, photos, prix, SKU VRM-{n°}). Jamais seul.
//   · vue « groupe » : cocher des annonces, choisir prix (montant ou %), quantité, délai d'envoi, texte en fin de
//     description ⇒ aperçu avant/après par annonce (lu chez eBay, la garde du prix appliquée) ⇒ SON « Appliquer ».
// UNE annonce par requête : une erreur n'arrête pas le reste, elle est dite sur SA ligne.
// Règles : src/ebay/dormantesGroupe.js ; route : api/ebay.js (dormantes · recreer · groupelire · groupe).
// Tout texte par tr() (eauto.dorm.*, eauto.grp.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useState } from 'react';
import { tr, monnaie, nombre } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Segmente, Bouton, Feuille, Vignette, Plaque } from '../natif/index.js';
import { DORMANT_JOURS, DORMANT_DEFAUT, DELAIS_ENVOI, GROUPE_MAX, RECREER_MAX, TEXTE_MAX, VUES_JOURS, recreable, aDesChanges, changesNormaux, sansVueDe } from './dormantesGroupe.js';
import './automatismes.css';
import { symboleDevise } from './justesse.js';   // (24 déc., ebay-p0) la devise du compte, jamais « € » en dur

const eur = (c, devise = 'EUR') => (Number.isInteger(c) ? monnaie(c / 100, devise || 'EUR') : '—');
const trOu = (k, v, repli) => { const r = tr(k, v); return r === k ? repli : r; };
const raisonDe = (r, v) => trOu('eauto.grp.raison.' + r, v || {}, trOu('eauto.raison.' + r, v || {}, tr('eauto.grp.raison.autre')));

// Ce qu'on sait d'une annonce, en une ligne : jours en ligne, observateurs, vues (seulement ce qui est lu).
function meta(a, vues) {
  const p = [];
  if (Number.isInteger(a.jours)) p.push(tr('eauto.dorm.jours', { n: nombre(a.jours) }));
  if (Number.isInteger(a.observateurs)) p.push(tr('eauto.dorm.obs', { n: nombre(a.observateurs) }));
  if (Number.isInteger(vues)) p.push(tr('eauto.dorm.vues', { n: nombre(vues) }));
  if (a.raisonDort === 'ventes-pas-lues') p.push(tr('eauto.dorm.ventesPasLues'));
  return p.join(' · ');
}

export default function DormantesGroupeEbay({ vue = 'dormantes', compte = 'principal', headers, confirm }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const groupe = vue === 'groupe';
  const [jours, setJours] = useState(DORMANT_DEFAUT);
  const [etat, setEtat] = useState(undefined);          // undefined en cours · { ok:false } pas su · la lecture
  const [vues, setVues] = useState(undefined);          // { itemId: vues } · null (eBay ne les a pas rendues) · undefined (en cours)
  // (11 déc., lot ebay-apres-vente) Le critère : « sans vente » (depuis N jours) ou « sans vue ni observateur » (30 jours, les
  // deux chiffres LUS chez eBay ; l'un pas dit ⇒ « pas su », jamais « 0 »).
  const [critere, setCritere] = useState('vente');
  const [coches, setCoches] = useState(() => new Set());
  const [resultats, setResultats] = useState({});       // itemId → { ok, texte }
  const [bilan, setBilan] = useState('');
  // Modifier plusieurs
  const [modePrix, setModePrix] = useState('aucun');
  const [valeurPrix, setValeurPrix] = useState('');
  const [quantite, setQuantite] = useState('');
  const [delai, setDelai] = useState('');
  const [texte, setTexte] = useState('');
  const [apercu, setApercu] = useState(null);           // { lignes: [{ a, annonce, ligne, ko }] }

  const lire = useCallback(async () => {
    let r;
    try { r = await appelerEbay('dormantes', { ...corpsCompte, jours: groupe ? 0 : critere === 'vues' ? VUES_JOURS : jours }, headers, { timeoutMs: 45000 }); }
    catch (e) { r = { ok: false, error: e.message }; }
    setEtat(r);
    // Les vues (30 jours, Analytics) : à côté si eBay les rend ; sinon rien n'est dit (jamais « 0 »).
    if (r && r.ok && !groupe) {
      appelerEbay('trafic', corpsCompte, headers).then((t) => {
        if (!t || t.ok === false || !Array.isArray(t.annonces)) { setVues(null); return; }
        const m = {}; for (const l of t.annonces) if (l && l.itemId && Number.isInteger(l.vues)) m[l.itemId] = l.vues;
        setVues(m);
      }).catch(() => setVues(null));
    }
  }, [compte, headers, groupe ? 0 : critere === 'vues' ? VUES_JOURS : jours, groupe]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setEtat(undefined); setCoches(new Set()); setResultats({}); setBilan(''); lire(); }, [lire]);
  // Le plancher de chaque N° est publié pour le serveur (src/ebay/publierPlanchers.js) : le prix d'un groupe en a besoin.
  useEffect(() => { if (groupe) { try { window.dispatchEvent(new CustomEvent('vrm:planchers-ebay', { detail: { force: true } })); } catch (_) {} } }, [groupe]);

  const titreVue = tr(groupe ? 'eauto.grp.titre' : 'eauto.dorm.titre');
  if (etat === undefined) return <div className="eauto" data-dorm="lecture" data-dorm-vue={vue}><Groupe titre={titreVue}><Rangee titre={tr('eauto.dorm.lecture')}/></Groupe></div>;
  if (!etat || !etat.ok) return (
    <div className="eauto" data-dorm="panne" data-dorm-vue={vue}>
      <Groupe titre={titreVue} pied={tr('eauto.panne.pied')}><Rangee titre={tr('eauto.dorm.panne')} sousTitre={(etat && etat.error) || ''} sousLignes={2}/></Groupe>
      <Bouton variante="teinte" onClick={() => { setEtat(undefined); return lire(); }} attrs={{ 'data-dorm-reessayer': '' }}>{tr('eauto.reessayer')}</Bouton>
    </div>
  );
  const toutes = Array.isArray(etat.annonces) ? etat.annonces : [];
  // « Sans vue ni observateur » : seulement ce qu'eBay a DIT (src/ebay/dormantesGroupe.js `sansVueDe`). Vues pas rendues ⇒ rien
  // n'est listé, et c'est dit ; une annonce dont un chiffre manque est comptée à part (« pas su »).
  const sv = !groupe && critere === 'vues' ? (vues === undefined ? undefined : sansVueDe(toutes, vues)) : false;
  const annonces = sv === false ? toutes : sv ? sv.liste : [];
  const max = groupe ? GROUPE_MAX : RECREER_MAX;
  const choisissable = (a) => (groupe ? true : recreable(a));
  const cochees = annonces.filter((a) => coches.has(a.itemId));
  const basculer = (a, v) => setCoches((s) => { const n = new Set(s); if (v) n.add(a.itemId); else n.delete(a.itemId); return n; });

  // ── RECRÉER (SON toucher, confirmé), une annonce à la fois ───────────────
  const recreer = async () => {
    const obs = cochees.reduce((s, a) => s + (Number.isInteger(a.observateurs) ? a.observateurs : 0), 0);
    // (23 déc., ebay-parite) LES FRAIS LUS AVANT : la vérification à blanc d'eBay pour chacune (rien de terminé) ; la
    // confirmation dit la somme lue et combien eBay n'a pas dites. Une annonce part avec le plafond de frais VU ici.
    const frais = {};
    for (const a of cochees) {
      try { const f = await appelerEbay('recreerfrais', { ...corpsCompte, itemId: a.itemId }, headers, { timeoutMs: 30000 }); frais[a.itemId] = Number.isInteger(f.fraisC) ? f.fraisC : null; }
      catch (_) { frais[a.itemId] = null; }
    }
    const lus = cochees.filter((a) => frais[a.itemId] != null);
    const totalC = lus.reduce((s, a) => s + frais[a.itemId], 0);
    const pasDits = cochees.length - lus.length;
    const fraisTxt = [lus.length ? tr('ebp23.recreer.fraisLus', { total: monnaie(totalC / 100, 'EUR') }) : '', pasDits ? tr('ebp23.recreer.fraisPasDits', { n: pasDits }) : ''].filter(Boolean).join(' · ');
    if (confirm) {
      const ok = await confirm({ title: tr('eauto.dorm.conf.titre', { n: String(cochees.length) }), desc: tr('eauto.dorm.conf.desc', { obs: nombre(obs) }) + '\n' + fraisTxt, ok: tr('eauto.dorm.conf.ok') });
      if (!ok) return '';
    }
    const res = {};
    let faites = 0;
    for (const a of cochees) {
      try {
        const r = await appelerEbay('recreer', { ...corpsCompte, itemId: a.itemId, numero: a.num, prixVu: (a.prixC / 100).toFixed(2), fraisMaxC: frais[a.itemId] != null ? frais[a.itemId] : 0, confirme: true }, headers, { write: true, timeoutMs: 45000 });
        res[a.itemId] = { ok: true, texte: tr(r.verifie === false ? 'eauto.dorm.res.aVerifier' : 'eauto.dorm.res.fait') };
        faites++;
      } catch (e) { res[a.itemId] = { ok: false, texte: ['frais', 'frais-apres-fin', 'frais-pas-lus'].includes(e.reason) ? (e.message || tr('ebp23.recreer.frais')) : e.reason === 'terminee' ? tr('eauto.dorm.res.terminee') : e.reason === 'incertain' ? tr('eauto.dorm.res.incertain') : raisonDe(e.reason || 'autre') }; }
      setResultats((x) => ({ ...x, [a.itemId]: res[a.itemId] }));
    }
    const phrase = tr('eauto.dorm.bilan', { n: String(faites), total: String(cochees.length) });
    setBilan(phrase); setCoches(new Set());
    await lire();
    setResultats(res);
    return phrase;
  };

  // ── MODIFIER PLUSIEURS : aperçu (lecture), puis SON « Appliquer » ─────────
  const changes = { prix: modePrix === 'aucun' ? null : { mode: modePrix, valeur: valeurPrix }, quantite, delai, texte };
  const pret = cochees.length > 0 && aDesChanges(changes) && !(modePrix !== 'aucun' && !valeurPrix.trim());
  const voirApercu = async () => {
    const ch = changesNormaux(changes);
    const lignes = [];
    for (const a of cochees) {
      try { const r = await appelerEbay('groupelire', { ...corpsCompte, itemId: a.itemId, changes: ch }, headers, { timeoutMs: 30000 }); lignes.push({ a, annonce: r.annonce, ligne: r.ligne }); }
      catch (e) { lignes.push({ a, ko: raisonDe(e.reason || 'autre') }); }
    }
    setApercu({ ch, lignes, resultats: null });
    return '';
  };
  const appliquer = async () => {
    const aEnvoyer = apercu.lignes.filter((l) => l.ligne && l.ligne.ok);
    const aConf = aEnvoyer.filter((l) => l.ligne.aConfirmer);
    if (confirm) {
      const ok = await confirm({ title: tr('eauto.grp.conf.titre', { n: String(aEnvoyer.length) }),
        desc: aConf.length ? tr('eauto.grp.conf.garde', { n: String(aConf.length), liste: aConf.map((l) => eur(l.annonce.prixC, l.annonce.devise) + ' → ' + eur(l.ligne.apres.prixC, l.annonce.devise)).join(', ') }) : tr('eauto.grp.conf.desc'), ok: tr('eauto.grp.conf.ok') });
      if (!ok) return '';
    }
    const res = {};
    let faites = 0;
    for (const l of aEnvoyer) {
      const an = l.annonce;
      try {
        const r = await appelerEbay('groupe', { ...corpsCompte, itemId: an.itemId, changes: apercu.ch, vu: { prixC: an.prixC, quantite: an.quantite, delai: an.delai }, confirmeC: l.ligne.aConfirmer ? l.ligne.apres.prixC : undefined, confirme: true }, headers, { write: true, timeoutMs: 45000 });
        res[an.itemId] = { ok: true, texte: tr(r.verifie === false ? 'eauto.dorm.res.aVerifier' : 'eauto.grp.res.fait') }; faites++;
      } catch (e) { res[an.itemId] = { ok: false, texte: e.reason === 'incertain' ? tr('eauto.dorm.res.incertain') : raisonDe(e.reason || 'autre') }; }
      setApercu((p) => (p ? { ...p, resultats: { ...(p.resultats || {}), [an.itemId]: res[an.itemId] } } : p));
    }
    const phrase = tr('eauto.grp.bilan', { n: String(faites), total: String(aEnvoyer.length) });
    setBilan(phrase); setResultats(res); setCoches(new Set());
    lire();
    return phrase;
  };
  // Avant → après d'une ligne de l'aperçu, en une phrase courte par champ.
  const avantApres = (an, li) => {
    const p = [];
    if (li.champs.includes('prix')) p.push(tr('eauto.grp.ap.prix', { avant: eur(an.prixC, an.devise), apres: eur(li.apres.prixC, an.devise) }));
    if (li.champs.includes('quantite')) p.push(tr('eauto.grp.ap.quantite', { avant: String(an.quantite), apres: String(li.apres.quantite) }));
    if (li.champs.includes('delai')) p.push(tr('eauto.grp.ap.delai', { avant: String(an.delai ?? '—'), apres: String(li.apres.delai) }));
    if (li.champs.includes('texte')) p.push(tr('eauto.grp.ap.texte'));
    return p.join(' · ');
  };

  const liste = (
    <Groupe titre={sv !== false ? tr('eauto.sv.liste', { n: sv ? nombre(annonces.length) : '—' }) : tr(groupe ? 'eauto.grp.liste' : 'eauto.dorm.liste', { n: nombre(annonces.length), jours: String(jours) })}
      pied={[etat.complet === false ? tr('eauto.dorm.incomplet', { n: nombre(etat.enLigne || 0) }) : '', sv && sv.pasSu.length ? tr('eauto.sv.pasSu', { n: nombre(sv.pasSu.length) }) : '', sv !== false ? tr('eauto.sv.gestes') : ''].filter(Boolean).join(' · ')}
      attrs={{ 'data-dorm-liste': String(annonces.length), 'data-dorm-critere': groupe ? 'groupe' : critere, 'data-sv-etat': sv === false ? undefined : sv === undefined ? 'lecture' : sv === null ? 'pas-su' : 'lu', 'data-sv-passu': sv ? String(sv.pasSu.length) : undefined }}>
      {sv === undefined ? <Rangee titre={tr('eauto.dorm.lecture')}/> : sv === null ? <Rangee titre={tr('eauto.sv.vuesPasLues')} valeur="—" attrs={{ 'data-sv-vues-pas-lues': '' }}/>
        : !annonces.length ? <Rangee titre={tr(groupe ? 'eauto.grp.aucune' : sv ? 'eauto.sv.aucune' : 'eauto.dorm.aucune')} attrs={{ 'data-dorm-vide': '' }}/> : null}
      {annonces.map((a) => {
        const r = resultats[a.itemId];
        const peut = choisissable(a);
        return (
          <Rangee key={a.itemId} titre={a.titre || a.itemId} lignes={2} vignette={<Vignette src={a.photo} alt="" taille={44}/>} plaque={a.num ? <Plaque numero={a.num}/> : null}
            sousTitre={peut || groupe ? meta(a, vues ? vues[a.itemId] : null) : tr('eauto.dorm.sansNum')} sousLignes={2}
            valeur={eur(a.prixC, a.devise)} note={r ? r.texte : ''}
            selection={peut ? { cochee: coches.has(a.itemId), libelle: tr('eauto.masse.cocher', { titre: a.titre || a.itemId }), indisponible: !coches.has(a.itemId) && coches.size >= max, onChange: (v) => basculer(a, v) } : null}
            href={a.url || ''} attrs={{ 'data-dorm-annonce': a.itemId, 'data-dorm-num': a.num || '', 'data-dorm-jours': a.jours != null ? String(a.jours) : '', 'data-dorm-choix': peut ? '1' : '0', 'data-dorm-resultat': r ? (r.ok ? 'fait' : 'refuse') : '' }}/>
        );
      })}
    </Groupe>
  );

  return (
    <div className="eauto" data-dorm="pret" data-dorm-vue={vue} data-dorm-compte={compte}>
      {bilan ? <p className="eauto-message" role="status" data-dorm-bilan="">{bilan}</p> : null}
      {!groupe ? (
        <div className="eauto-choix" data-dorm-critere-choix="">
          <Segmente libelle={tr('eauto.sv.critere')} valeur={critere} onChange={(v) => { setCritere(v); setCoches(new Set()); }}
            options={[{ cle: 'vente', libelle: tr('eauto.sv.c.vente'), attrs: { 'data-dorm-c': 'vente' } }, { cle: 'vues', libelle: tr('eauto.sv.c.vues'), attrs: { 'data-dorm-c': 'vues' } }]}/>
        </div>
      ) : null}
      {!groupe && critere === 'vente' ? (
        <div className="eauto-choix" data-dorm-jours-choix="">
          <Segmente libelle={tr('eauto.dorm.depuis')} valeur={String(jours)} onChange={(v) => setJours(Number(v))}
            options={DORMANT_JOURS.map((v) => ({ cle: String(v), libelle: tr('eauto.jours', { n: String(v) }), attrs: { 'data-dorm-j': String(v) } }))}/>
        </div>
      ) : null}
      {liste}
      {groupe && annonces.length ? (
        <Groupe titre={tr('eauto.grp.changer')} attrs={{ 'data-grp-form': '' }}>
          <div className="eauto-masse">
            <Segmente libelle={tr('eauto.grp.prix')} valeur={modePrix} onChange={setModePrix}
              options={[{ cle: 'aucun', libelle: tr('eauto.grp.inchange'), attrs: { 'data-grp-prix': 'aucun' } }, { cle: 'montant', libelle: tr('eauto.grp.montant'), attrs: { 'data-grp-prix': 'montant' } }, { cle: 'pct', libelle: '%', attrs: { 'data-grp-prix': 'pct' } }]}/>
            {modePrix !== 'aucun' ? <label className="eauto-champ"><span>{tr(modePrix === 'pct' ? 'eauto.grp.pctLib' : 'eauto.grp.montantLib', { devise: symboleDevise((cochees[0] || annonces[0] || {}).devise || 'EUR') })}</span>
              <input value={valeurPrix} onChange={(e) => setValeurPrix(e.target.value)} inputMode={modePrix === 'pct' ? 'text' : 'decimal'} placeholder={modePrix === 'pct' ? '-10' : '49'} data-grp-valeur=""/></label> : null}
            <label className="eauto-champ"><span>{tr('eauto.grp.quantite')}</span><input value={quantite} onChange={(e) => setQuantite(e.target.value)} inputMode="numeric" placeholder={tr('eauto.grp.inchange')} data-grp-quantite=""/></label>
            <label className="eauto-champ"><span>{tr('eauto.grp.delai')}</span>
              <select value={delai} onChange={(e) => setDelai(e.target.value)} data-grp-delai="">
                <option value="">{tr('eauto.grp.inchange')}</option>
                {DELAIS_ENVOI.map((v) => <option key={v} value={String(v)}>{tr('eauto.jours', { n: String(v) })}</option>)}
              </select></label>
            <label className="eauto-champ"><span>{tr('eauto.grp.texte')}</span><textarea value={texte} maxLength={TEXTE_MAX} rows={3} onChange={(e) => setTexte(e.target.value)} placeholder={tr('eauto.grp.textePh')} data-grp-texte=""/></label>
          </div>
        </Groupe>
      ) : null}
      {annonces.length ? (groupe
        ? <Bouton variante="plein" large indisponible={!pret} raison={!cochees.length ? tr('eauto.masse.rien') : !pret ? tr('eauto.grp.rienAChanger') : ''} onClick={voirApercu} attrs={{ 'data-grp-apercu': String(cochees.length) }}>{tr('eauto.grp.voir', { n: String(cochees.length) })}</Bouton>
        : <Bouton variante="plein" large indisponible={!cochees.length} raison={!cochees.length ? tr('eauto.masse.rien') : ''} onClick={recreer} attrs={{ 'data-dorm-recreer': String(cochees.length) }}>{tr('eauto.dorm.recreer', { n: String(cochees.length) })}</Bouton>) : null}

      {apercu ? (
        <Feuille onFermer={() => setApercu(null)} titre={tr('eauto.grp.ap.titre', { n: String(apercu.lignes.length) })} attrs={{ 'data-grp-feuille': '' }}>
          <Groupe>
            {apercu.lignes.map((l) => {
              const an = l.annonce || {};
              const r = apercu.resultats && apercu.resultats[l.a.itemId];
              const sous = l.ko ? l.ko : l.ligne.ok ? avantApres(an, l.ligne) : l.ligne.inchangee ? tr('eauto.grp.ap.inchangee') : raisonDe(l.ligne.refus[0].raison, { p: eur(l.ligne.refus[0].plancherC, an.devise) });
              return (
                <Rangee key={l.a.itemId} titre={l.a.titre || l.a.itemId} plaque={l.a.num ? <Plaque numero={l.a.num}/> : null} sousTitre={sous} sousLignes={3}
                  note={r ? r.texte : l.ligne && l.ligne.aConfirmer ? tr('eauto.grp.ap.aConfirmer') : ''}
                  attrs={{ 'data-grp-ligne': l.a.itemId, 'data-grp-ok': l.ligne && l.ligne.ok ? '1' : '0', 'data-grp-aconfirmer': l.ligne && l.ligne.aConfirmer ? '1' : '0', 'data-grp-apres-c': l.ligne && l.ligne.apres && l.ligne.apres.prixC != null ? String(l.ligne.apres.prixC) : '', 'data-grp-resultat': r ? (r.ok ? 'fait' : 'refuse') : '' }}/>
              );
            })}
          </Groupe>
          <div className="eauto-pied-feuille">
            <Bouton variante="plein" indisponible={!apercu.lignes.some((l) => l.ligne && l.ligne.ok) || !!apercu.resultats} raison={!apercu.lignes.some((l) => l.ligne && l.ligne.ok) ? tr('eauto.recap.aucune') : ''}
              onClick={appliquer} attrs={{ 'data-grp-appliquer': String(apercu.lignes.filter((l) => l.ligne && l.ligne.ok).length) }}>
              {tr('eauto.grp.appliquer', { n: String(apercu.lignes.filter((l) => l.ligne && l.ligne.ok).length) })}
            </Bouton>
          </div>
        </Feuille>
      ) : null}
    </div>
  );
}
