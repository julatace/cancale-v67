// ── src/ebay/VariationsEbay.jsx — une annonce, plusieurs variantes · le stock relu (9 déc.) ─────────────
// FeuilleVariantesEbay : les brouillons qu'IL a cochés ⇒ UNE annonce à variantes (chaque variante = le N° de
//   SON brouillon). On voit tout ce qui part, on vérifie à blanc (frais), une confirmation, puis la publication.
// FeuilleStockEbay : ses annonces à plusieurs exemplaires ou à variantes, la quantité RELUE chez eBay (« — »
//   quand eBay n'a pas répondu, jamais 0). Lecture seule.
// Règles : src/ebayVariations.js (écran) et api/_lib/ebay-variations.js (route, relue côté serveur).
import React from 'react';
import { Feuille, Groupe, Rangee, Bouton } from '../natif/index.js';
import { tr, monnaie } from '../i18n/index.js';
import { proposerVariantes, lignesStock, ligneRelue } from '../ebayVariations.js';

export { lignesStock };
const eur = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? monnaie(n, 'EUR') : '—'; };

//   brouillons : les brouillons cochés ; itemDe : itemDeBrouillon ; appel(corps) ⇒ { code, j } ;
//   corpsCompte(ref) ⇒ { compte… } ; confirmer(opts) ⇒ bool ; uuid() ⇒ 32 hex ; surFini(j, ids).
// (29 déc., revue) `rangerUuid(ids, neuf)` ⇒ { ok, uuid } : l'identifiant d'envoi RANGÉ dans les brouillons AVANT l'envoi (celui déjà rangé
// gagne) — une feuille rouverte après une coupure renvoie le MÊME, jamais une seconde annonce ; pas rangé ⇒ rien ne part.
export function FeuilleVariantesEbay({ brouillons = [], itemDe, onFermer, appel, corpsCompte = () => ({}), confirmer, uuid, surFini = null, rangerUuid = null }) {
  const [nomVoulu, setNomVoulu] = React.useState('');
  const [verif, setVerif] = React.useState(null);     // null · { etat:'en-cours'|'ok'|'refus', frais, texte }
  const [issue, setIssue] = React.useState(null);     // null · { etat:'en-cours'|'fait'|'refus'|'incertain', texte, url }
  const uuidEnvoi = React.useRef('');
  const p = React.useMemo(() => proposerVariantes({ brouillons, itemDe, nomVoulu }), [brouillons, itemDe, nomVoulu]);
  const corps = p.ok ? { item: p.item, variantes: { nom: p.nom, liste: p.liste }, ...corpsCompte(p.compte) } : null;
  const cleCorps = corps ? JSON.stringify(corps) : '';
  React.useEffect(() => { setVerif(null); uuidEnvoi.current = ''; }, [cleCorps]);   // ce qui a été vérifié est ce qui part
  const occupe = (verif && verif.etat === 'en-cours') || (issue && issue.etat === 'en-cours');
  const fait = issue && issue.etat === 'fait';
  const verifier = async () => {
    if (!corps || occupe) return;
    setVerif({ etat: 'en-cours' });
    const r = await appel({ action: 'variantesverif', ...corps });
    const j = r && r.j;
    setVerif(j && j.ok ? { etat: 'ok', frais: j.fees == null ? null : Number(j.fees), cle: cleCorps }
      : { etat: 'refus', texte: (j && j.error) || tr('ebvar.incertain') });
  };
  const publier = async () => {
    if (!corps || occupe || fait || !(verif && verif.etat === 'ok' && verif.cle === cleCorps)) return;
    const desc = p.lignes.map((l) => tr('ebvar.ligne', { n: l.numero, valeur: l.valeur, prix: eur(l.prix) })).join('\n') + '\n' + tr('ebvar.confDesc');
    const ok = await confirmer({ title: tr('ebvar.confTitre', { n: p.lignes.length }), desc, ok: tr('ebvar.confOk'), cancel: tr('ebvar.annuler') });
    if (!ok) return;
    if (!uuidEnvoi.current) {   // gardé : un second essai après une coupure ne double rien
      if (rangerUuid) {
        const w = await rangerUuid(p.lignes.map((l) => l.id), uuid());
        if (!w || !w.ok || !w.uuid) { setIssue({ etat: 'refus', texte: tr('rea.var.pasRange') }); return; }
        uuidEnvoi.current = w.uuid;
      } else uuidEnvoi.current = uuid();
    }
    setIssue({ etat: 'en-cours' });
    const r = await appel({ action: 'variantespublier', ...corps, uuid: uuidEnvoi.current, confirme: true });
    const j = r && r.j;
    if (j && j.ok) { setIssue({ etat: 'fait', url: j.url || '' }); if (surFini) surFini(j, p.lignes.map((l) => l.id)); }
    else if (!r || r.code === 0 || r.code === 504 || (j && j.reason === 'incertain')) setIssue({ etat: 'incertain', texte: (j && j.error) || tr('ebvar.incertain') });
    else setIssue({ etat: 'refus', texte: (j && j.error) || tr('ebvar.incertain') });
  };
  const pret = verif && verif.etat === 'ok' && verif.cle === cleCorps;
  return (
    <Feuille ouverte onFermer={issue && issue.etat === 'en-cours' ? () => {} : onFermer} titre={tr('ebvar.titre')} attrs={{ 'data-ebay-variantes': p.ok ? 'pret' : p.raison }}
      pied={!p.ok || fait ? null : pret
        ? <Bouton variante="plein" large chargement={issue && issue.etat === 'en-cours'} onClick={publier} attrs={{ 'data-ebay-variantes-publier': String(p.lignes.length) }}>{tr('ebvar.publier', { n: p.lignes.length })}</Bouton>
        : <Bouton variante="teinte" large chargement={verif && verif.etat === 'en-cours'} onClick={verifier} attrs={{ 'data-ebay-variantes-verifier': '' }}>{tr('ebvar.verifier')}</Bouton>}>
      <p style={{ margin: '0 var(--n-marge, 16px) 12px', color: 'var(--n-encre-2)' }}>{tr('ebvar.explique')}</p>
      {!p.ok ? <p data-ebay-variantes-raison={p.raison} style={{ margin: '0 var(--n-marge, 16px) 12px', fontWeight: 600 }}>{tr('ebvar.r.' + p.raison)}</p> : (<>
        {p.noms.length > 1 ? (
          <Groupe titre={tr('ebvar.change')}>
            {p.noms.map((n) => <Rangee key={n} titre={n} selectionnee={n === p.nom} onClick={() => setNomVoulu(n)} attrs={{ 'data-ebay-variantes-nom': n, 'aria-pressed': n === p.nom ? 'true' : 'false' }}/>)}
          </Groupe>
        ) : null}
        <Groupe titre={tr('ebvar.variantes', { nom: p.nom })}>
          {p.lignes.map((l) => (
            <Rangee key={l.id} titre={tr('ebvar.ligneTitre', { n: l.numero, valeur: l.valeur })} sousTitre={l.titre} valeur={eur(l.prix)}
              attrs={{ 'data-ebay-variante': l.numero, 'data-sku': 'VRM-' + l.numero, 'data-valeur': l.valeur, 'data-prix': l.prix }}/>
          ))}
        </Groupe>
        <Groupe titre={tr('ebvar.commun')}>
          <Rangee titre={p.item.title} sousTitre={tr('ebvar.livraison')} attrs={{ 'data-ebay-variantes-commun': '' }}/>
        </Groupe>
        {verif ? <p data-ebay-variantes-verif={verif.etat} style={{ margin: '0 var(--n-marge, 16px) 12px', fontWeight: verif.etat === 'refus' ? 600 : 400 }}>
          {verif.etat === 'en-cours' ? tr('ebvar.verifEnCours') : verif.etat === 'ok' ? tr('ebvar.verifOk', { frais: verif.frais == null ? '—' : eur(verif.frais) }) : verif.texte}</p> : null}
        {issue && issue.etat !== 'en-cours' ? <p data-ebay-variantes-issue={issue.etat} style={{ margin: '0 var(--n-marge, 16px) 12px', fontWeight: 600 }}>
          {issue.etat === 'fait' ? tr('ebvar.fait') : issue.texte}{issue.url ? <>{' '}<a href={issue.url} target="_blank" rel="noopener noreferrer" className="sb-lien">{tr('ebvar.voir')}</a></> : null}</p> : null}
      </>)}
    </Feuille>
  );
}

//   annonces : les annonces lues (`ebay_listings`) ; appel ; corpsCompte.
export function FeuilleStockEbay({ annonces = [], onFermer, appel, corpsCompte = () => ({}) }) {
  const base = React.useMemo(() => lignesStock(annonces), [annonces]);
  const [lues, setLues] = React.useState({});           // itemId ⇒ ligne relue
  const [enCours, setEnCours] = React.useState(false);
  const relire = async () => {
    if (enCours) return;
    setEnCours(true);
    for (const l of base) {
      let r = null; try { r = await appel({ action: 'quantiteslire', itemId: l.itemId, ...corpsCompte(l.compte) }); } catch (_) { r = null; }
      setLues((m) => ({ ...m, [l.itemId]: ligneRelue(l, r && r.j) }));
    }
    setEnCours(false);
  };
  React.useEffect(() => { relire(); }, []);   // relu à l'ouverture : la quantité vient d'eBay
  const dispoTxt = (d) => (d == null ? '—' : d === 0 ? tr('ebstock.epuise') : tr('ebstock.dispo', { n: d }));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebstock.titre')} attrs={{ 'data-ebay-stock': String(base.length) }}
      pied={<Bouton variante="teinte" large chargement={enCours} onClick={relire} attrs={{ 'data-ebay-stock-relire': '' }}>{tr('ebstock.relire')}</Bouton>}>
      <p style={{ margin: '0 var(--n-marge, 16px) 12px', color: 'var(--n-encre-2)' }}>{tr('ebstock.explique')}</p>
      {base.map((l0) => {
        const l = lues[l0.itemId] || l0;
        const pasRelue = lues[l0.itemId] && lues[l0.itemId].relue === false;
        return (
          <Groupe key={l.itemId} titre={l.titre} pied={pasRelue ? tr('ebstock.pasSu') : ''} attrs={{ 'data-ebay-stock-annonce': l.itemId, 'data-relue': lues[l0.itemId] ? String(lues[l0.itemId].relue) : 'attente' }}>
            {l.variantes ? l.variantes.map((v) => (
              <Rangee key={v.sku || v.valeur} titre={v.numero ? tr('ebvar.ligneTitre', { n: v.numero, valeur: v.valeur }) : v.valeur} valeur={dispoTxt(v.dispo)}
                attrs={{ 'data-ebay-stock-variante': v.numero || '', 'data-dispo': v.dispo == null ? '' : String(v.dispo) }}/>
            )) : (
              <Rangee titre={l.numero ? tr('ebstock.numero', { n: l.numero }) : tr('ebstock.sansNumero')} valeur={dispoTxt(l.dispo)}
                attrs={{ 'data-ebay-stock-exemplaires': l.numero || '', 'data-dispo': l.dispo == null ? '' : String(l.dispo) }}/>
            )}
          </Groupe>
        );
      })}
    </Feuille>
  );
}
