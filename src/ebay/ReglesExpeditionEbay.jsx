// ════════════════════════════════════════════════════════════════════════════
//  eBAY › RÉGLAGES DE VENTE : SES LIVRAISONS (règles d'expédition) — 11 déc. 2026, lot ebay-tout-dans-vrm
// ════════════════════════════════════════════════════════════════════════════
// Julien (capture 390 « nulle ») : un vendeur veut dire « je propose ces livraisons à ce prix ». Donc :
//   · la liste : « Livraison · {nom} », ses modes en clair (« Colissimo point relais 5,50 € ») ; « + » = une nouvelle ;
//   · la feuille : titre vu par l'acheteur, UNE rangée par mode (nom lisible, prix à droite, toucher ⇒ le prix),
//     « Expédié sous » en choix 1/2/3 jours, une phrase (« L'acheteur paie le port. »), UN plein « Enregistrer »,
//     éteint tant que rien n'a changé ;
//   · « Nouvelle livraison » : un geste à part (son nom en clair, la livraison de départ).
// Chaque écriture : SON toucher, confirmée, relue chez eBay (serveur : api/_lib/ebay-expedition.js). Lecture et noms
// lisibles PARTAGÉS avec la publication (src/ebay/livraisonEbay.js : `lireExpeditions`, `nomServiceLisible`, UNE seule fonction avec ebay-publier).
// §2.8 : « offert » n'existe que si le serveur le permet pour CE compte (jamais celui du propriétaire), se choisit
// mode par mode dans la feuille du prix, et demande une SECONDE confirmation. Textes : tr('eexp.*').
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useState } from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Feuille, Segmente } from '../natif/index.js';
import { nomServiceLisible } from './livraisonEbay.js';
import { issueDe } from './GestesApresVenteEbay.jsx';

const corps = (compte) => (compte && compte !== 'principal' ? { compte } : {});
const cle = (s) => (s.international ? 'I:' : 'D:') + s.code;
const eur = (c) => monnaie(c / 100, 'EUR');
const enCentimes = (t) => { const s = String(t || '').trim().replace(',', '.'); return /^\d{1,4}(\.\d{1,2})?$/.test(s) && Number(s) > 0 ? Math.round(Number(s) * 100) : null; };
// Le nom d'un mode : LA fonction partagée avec la publication (`nomServiceLisible`), ses mots traduits —
// « Colissimo point relais », « Colissimo à domicile » ; l'étranger le dit.
export function nomMode(s) {
  const base = nomServiceLisible(s.code, { relais: tr('eexp.mot.relais'), domicile: tr('eexp.mot.domicile'), international: tr('eexp.mot.international') });
  return s.international && !/international|intl|world|europe|monde/i.test(String(s.code || '')) ? tr('eexp.etranger', { n: base }) : base;
}
const prixMode = (s, offert, prixC) => (offert ? tr('eexp.offert') : prixC == null ? tr('eexp.calcule') : eur(prixC));
const avantVu = (r) => ({ nom: r.nom, delai: r.delai, services: r.services.map((s) => ({ code: s.code, international: s.international, prixC: s.prixC, offert: s.offert })) });
const JOURS = [1, 2, 3];

export default function ReglesExpeditionEbay({ compte = 'principal', headers, confirm }) {
  const [l, setL] = useState(undefined), [raison, setRaison] = useState(''), [offertPermis, setOffertPermis] = useState(false);
  const [ouverte, setOuverte] = useState(null), [nouvelle, setNouvelle] = useState(false), [dit, setDit] = useState('');
  const lire = async () => {
    setL(undefined);
    try { const j = await appelerEbay('expeditionlire', corps(compte), headers); setL(Array.isArray(j.regles) ? j.regles : null); setOffertPermis(j.offertPermis === true); setRaison(''); }
    catch (e) { setL(null); setRaison(issueDe(e)); }
  };
  useEffect(() => { lire(); }, [compte]);
  const fait = async (texte) => { setOuverte(null); setNouvelle(false); setDit(texte); await lire(); };
  return (
    <>
      <Groupe titre={tr('eexp.titre')} pied={dit || tr('eexp.pied')}
        action={Array.isArray(l) && l.length ? <Bouton variante="texte" onClick={() => { setDit(''); setNouvelle(true); }} attrs={{ 'data-eexp-nouvelle': '' }}>{tr('eexp.plus')}</Bouton> : null}
        attrs={{ 'data-eexp': l === undefined ? 'en-cours' : l === null ? 'pas-su' : String(l.length) }}>
        {l === undefined && <Rangee titre={tr('etv.lecture')}/>}
        {l === null && <Rangee titre={tr('eexp.passu')} sousTitre={raison} sousLignes={2} onClick={lire} fin="chevron"/>}
        {Array.isArray(l) && !l.length && <Rangee titre={tr('eexp.aucune')} sousTitre={tr('eexp.aucuneSous')} attrs={{ 'data-eexp-aucune': '' }}/>}
        {(l || []).map((r) => (
          <Rangee key={r.id} titre={tr('eexp.livraison', { nom: r.nom || r.id })} lignes={2} sousLignes={2}
            sousTitre={r.services.slice(0, 3).map((s) => `${nomMode(s)} ${prixMode(s, s.offert, s.prixC)}`).join(' · ')}
            valeur={r.delai != null ? tr('eexp.jours', { n: r.delai }) : null} fin="chevron"
            onClick={() => { setDit(''); setOuverte(r); }} attrs={{ 'data-eexp-regle': r.id, 'data-eexp-offert': r.portOffert ? '1' : '0' }}/>
        ))}
      </Groupe>
      {ouverte ? <FeuilleLivraison regle={ouverte} compte={compte} headers={headers} confirm={confirm} offertPermis={offertPermis} onFermer={() => setOuverte(null)} onFait={fait}/> : null}
      {nouvelle && Array.isArray(l) && l.length ? <FeuilleNouvelle regles={l} compte={compte} headers={headers} confirm={confirm} onFermer={() => setNouvelle(false)} onFait={fait}/> : null}
    </>
  );
}

// ── UNE LIVRAISON : ses modes et leur prix, son délai ─────────────────────────────────────────────
function FeuilleLivraison({ regle, compte, headers, confirm, offertPermis, onFermer, onFait }) {
  const [delai, setDelai] = useState(regle.delai);
  const [prix, setPrix] = useState(() => Object.fromEntries(regle.services.map((s) => [cle(s), s.offert ? null : s.prixC])));
  const [offert, setOffert] = useState(() => Object.fromEntries(regle.services.map((s) => [cle(s), !!s.offert])));
  const [mode, setMode] = useState(null), [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState('');
  // Les changements : seulement ce qui diffère de la livraison lue.
  const ch = { prix: {}, offert: {} };
  if (delai != null && delai !== regle.delai) ch.delai = delai;
  for (const s of regle.services) {
    const k = cle(s);
    if (offert[k] && !s.offert) ch.offert[k] = true;
    else if (!offert[k] && prix[k] != null && (s.offert || prix[k] !== s.prixC)) ch.prix[k] = prix[k];
  }
  const offre = Object.values(ch.offert).some(Boolean);
  const rien = ch.delai == null && !Object.keys(ch.prix).length && !offre;
  const jours = JOURS.includes(regle.delai) || regle.delai == null ? JOURS : [...JOURS, regle.delai].sort((a, b) => a - b);
  const enregistrer = async () => {
    if (rien) return;
    if (!(await confirm({ title: tr('eexp.c.modifier', { nom: regle.nom }), desc: tr('eexp.c.desc'), ok: tr('eexp.enregistrer'), cancel: tr('etv.non') }))) return;
    if (offre && !(await confirm({ title: tr('eexp.c.offertTitre'), desc: tr('eexp.c.offertDesc'), ok: tr('eexp.c.offertOk'), cancel: tr('etv.non'), danger: true, irreversible: true }))) return;
    setEnvoi(true); setErreur('');
    const action = 'expeditionmodifier';
    try {
      const j = await appelerEbay(action, { ...corps(compte), politiqueId: regle.id, avantVu: avantVu(regle), changements: ch, confirme: true, ...(offre ? { offertConfirme: true } : {}) }, headers, { write: true });
      onFait(j.fait ? tr('eexp.faite') : tr('etv.envoye'));
    } catch (e) { setErreur(issueDe(e)); }
    finally { setEnvoi(false); }
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('eexp.livraison', { nom: regle.nom || regle.id })} detente="pleine" attrs={{ 'data-eexp-feuille': regle.id }}
      pied={<Bouton variante="plein" large indisponible={rien || envoi} chargement={envoi} onClick={enregistrer} attrs={{ 'data-eexp-enregistrer': rien ? '0' : '1' }}>{tr('eexp.enregistrer')}</Bouton>}>
      <Groupe titre={tr('eexp.modes')} pied={tr('eexp.acheteurPaie')}>
        {regle.services.map((s) => {
          const k = cle(s), modifiable = s.prixC != null || s.offert;
          return <Rangee key={k} titre={nomMode(s)} valeur={prixMode(s, offert[k], prix[k])} valeurForte={!!ch.prix[k] || !!ch.offert[k]}
            fin={modifiable ? 'chevron' : null} onClick={modifiable ? () => setMode(s) : null} attrs={{ 'data-eexp-service': k }}/>;
        })}
      </Groupe>
      <Groupe>
        <Rangee titre={tr('eexp.delaiTitre')} attrs={{ 'data-eexp-delai': String(delai == null ? '' : delai) }}
          fin={<Segmente libelle={tr('eexp.delaiTitre')} valeur={delai} onChange={setDelai} options={jours.map((n) => ({ cle: n, libelle: tr('eexp.jours', { n }), attrs: { 'data-eexp-jours': String(n) } }))}/>}/>
      </Groupe>
      {erreur ? <p role="status" data-eexp-erreur="">{erreur}</p> : null}
      {mode ? <FeuillePrix s={mode} prixC={prix[cle(mode)]} offert={offert[cle(mode)]} offertPermis={offertPermis} onFermer={() => setMode(null)}
        onValider={(p, o) => { const k = cle(mode); setPrix((x) => ({ ...x, [k]: p })); setOffert((x) => ({ ...x, [k]: o })); setMode(null); }}/> : null}
    </Feuille>
  );
}

// ── LE PRIX D'UN MODE (et « offert », seulement si le serveur le permet) ─────────────────────────────
// Le prix se pose sur la rangée, sans le cadre de focus global (une couche v4 en !important le dessine) : seul un style posé
// sur l'élément passe devant ; le focus reste visible par le trait dessous (automatismes.css).
function sansCadre(el) { if (el) { el.style.setProperty('outline', 'none', 'important'); el.style.setProperty('border-color', 'transparent', 'important'); el.style.setProperty('background', 'transparent', 'important'); el.style.setProperty('box-shadow', 'inset 0 -2px 0 var(--n-bord-controle, currentColor)', 'important'); } }

function FeuillePrix({ s, prixC, offert, offertPermis, onFermer, onValider }) {
  const [t, setT] = useState(prixC == null ? '' : (prixC / 100).toFixed(2).replace('.', ','));
  const [o, setO] = useState(!!offert);
  const c = enCentimes(t), ok = o || c != null;
  return (
    <Feuille ouverte onFermer={onFermer} titre={nomMode(s)} attrs={{ 'data-eexp-prix-feuille': cle(s) }}
      pied={<Bouton variante="plein" large indisponible={!ok} onClick={() => onValider(o ? null : c, o)} attrs={{ 'data-eexp-prix-ok': '' }}>{tr('eexp.valider')}</Bouton>}>
      <Groupe>
        {!o ? <Rangee titre={tr('eexp.prixAcheteur')} fin={<span className="eexp-prix">
          <input className="n-champ-saisie" inputMode="decimal" autoFocus maxLength={7} aria-label={tr('eexp.prixAcheteur')} value={t}
            onChange={(e) => setT(e.target.value.replace(/[^\d.,]/g, '').slice(0, 7))} style={{ width: 88, textAlign: 'right' }} data-eexp-prix={cle(s)}
            ref={sansCadre}/> €</span>}/> : null}
        {offertPermis && s.prixC != null || offertPermis && s.offert ? <Rangee titre={tr('eexp.offrir')} interrupteur={{ actif: o, onChange: (v) => setO(!!v), libelle: tr('eexp.offrir') }} attrs={{ 'data-eexp-offrir': cle(s) }}/> : null}
      </Groupe>
    </Feuille>
  );
}

// ── NOUVELLE LIVRAISON : une copie d'une livraison, sous SON nom ─────────────────────────────────────
function FeuilleNouvelle({ regles, compte, headers, confirm, onFermer, onFait }) {
  const [nom, setNom] = useState(''), [depuis, setDepuis] = useState(regles[0].id), [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState('');
  const r = regles.find((x) => x.id === depuis) || regles[0];
  const pret = !!nom.trim() && !envoi;
  const creer = async () => {
    if (!nom.trim()) return;
    if (!(await confirm({ title: tr('eexp.c.creer', { nom: nom.trim() }), desc: tr('eexp.c.creerDesc', { nom: r.nom }), ok: tr('eexp.creer'), cancel: tr('etv.non') }))) return;
    setEnvoi(true); setErreur('');
    const action = 'expeditioncreer';
    try {
      const j = await appelerEbay(action, { ...corps(compte), depuisId: r.id, avantVu: avantVu(r), changements: { nom: nom.trim() }, confirme: true }, headers, { write: true });
      onFait(j.fait ? tr('eexp.creee') : tr('etv.envoye'));
    } catch (e) { setErreur(issueDe(e)); }
    finally { setEnvoi(false); }
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('eexp.nouvelle')} detente="pleine" attrs={{ 'data-eexp-nouvelle-feuille': '' }}
      pied={<Bouton variante="plein" large indisponible={!pret} chargement={envoi} onClick={creer} attrs={{ 'data-eexp-creer': '' }}>{tr('eexp.creer')}</Bouton>}>
      <Groupe titre={tr('eexp.nom')}>
        <div className="eexp-champ"><input className="n-champ-saisie" maxLength={64} aria-label={tr('eexp.nom')} placeholder={tr('eexp.nomExemple')} value={nom}
          onChange={(e) => setNom(e.target.value)} style={{ width: '100%' }} data-eexp-copie-nom=""/></div>
      </Groupe>
      <Groupe titre={tr('eexp.depuis')}>
        {regles.map((x) => <Rangee key={x.id} titre={tr('eexp.livraison', { nom: x.nom || x.id })} selectionnee={x.id === depuis} fin={x.id === depuis ? 'coche' : null}
          onClick={() => setDepuis(x.id)} attrs={{ 'data-eexp-depuis': x.id }}/>)}
      </Groupe>
      {erreur ? <p role="status" data-eexp-erreur="">{erreur}</p> : null}
    </Feuille>
  );
}
