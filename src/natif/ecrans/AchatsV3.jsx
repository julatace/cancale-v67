// ── ACHATS, LE DESSIN v3 (8 déc. — Julien : « vas-y applique ça », les maquettes iPhone « droite » et ordinateur « B ») ──────
// Téléphone (390), de haut en bas : le grand titre et ses trois ronds (Calculette, Relier, ⋯ — la coque) ; les puces « À jour » et
// « Données du … ? » (src/achats/PucesAchats.jsx, la coque) ; Plateformes · Comptes (la coque) ; PUIS ici :
//   · les compteurs « À retirer · En route · À relier » (une case de 52 : le nombre sur le libellé ; l'active pleine d'encre) ;
//   · la recherche « Achat, N°, code », le tri (Priorité) et « Liste » (deux ronds) ;
//   · la liste : À retirer groupée PAR POINT RELAIS (épingle, nom, nombre ; une rangée par colis : vignette, titre,
//     « Jusqu'au … », le code en plaque à chasse fixe — « QR » quand le code est un QR) ; En route, À relier : leurs achats ;
//   · « N remboursés ou plus anciens › » ; la carte « Argent à revenir » EN BAS.
// Ordinateur (≥ 1024, « B ») : la barre d'outils (compteurs sur une ligne, recherche, Priorité ⌄), puis deux colonnes — la liste à
// gauche ; à droite (360) la carte « Argent à revenir », la carte « Points relais » (nom, nombre ; toucher met le point en vue) et
// le lien des remboursés.
// AUCUN NOMBRE N'EST CALCULÉ ICI : la vitrine (src/natif/ecrans/AchatsVitrine.jsx) passe ses comptes — « À retirer » = les colis
// COMPTÉS des points (`colisDuPoint`, la règle de la section, du widget et de Ma journée, §5 ; null = pas su ⇒ « — ») ; « En route »
// = les achats en route ou « arrivée à confirmer » ; « À relier » = les achats libres de la série. Chaque case montre la liste de SON
// nombre. Code et relais par identité seulement (ceux du colis du point) ; le QR est celui FOURNI (jamais fabriqué), en grand
// dans le comptoir des codes (`Guichet`), qui porte aussi « Retiré ».
// Rien n'est perdu : « Liste » ramène le tableau détaillé (arrivés, payés, annulés, autres sites : tout y est) ; les colis « à
// vérifier » restent dits (une ligne, ils se déplient dans leur point) ; « ⋯ » porte Ajouter, Retrouver, Arrivée, Points relais,
// le compte et l'aide.
import React from 'react';
import { tr, date as dateLangue } from '../../i18n/index.js';
import { Pilule, PiluleMenu, IconeV3, ListeGroupee, LigneListe, LigneAlerte, Compteurs, Capsule } from '../v3.jsx';
import { poserVueAchats } from '../../achats/vitrineRetraits.js';
import { mentionVerif } from '../../retraitsVue.js';
import { nomPlateforme } from '../../plateformes.js';
import './achats-v3.css';

const PAR_PAGE = 30;
const jourCourt = (j) => { try { return dateLangue(new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(j)) ? j + 'T12:00:00' : j), { day: 'numeric', month: 'short' }); } catch (_) { return String(j || ''); } };
const jourMs = (ms) => (ms ? jourCourt(ms) : '');
// Le code lu « 482913 » s'écrit « 482 913 » (lisible au comptoir) ; un autre format reste tel quel.
const codeLisible = (c) => String(c || '').replace(/^(\d{3})(\d{3})$/, '$1 $2');

const SansPhoto = () => <span className="av3-sans-photo" aria-hidden="true"><IconeV3 nom="chaussure" taille={22}/></span>;

// Une rangée d'achat (En route, À relier) : photo, titre · taille, icône + point (ou transporteur) · date, prix.
function RangeeAchat({ t, Photo, onToucher }) {
  const l = t.ligne;
  const lieu = l ? ((l.point && l.point.nom) || (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || '') : '';
  const ic = t.cat === 'route' || t.cat === 'confirmer' ? 'camion' : t.cat === 'relier' ? 'lien' : 'colis';
  const sous = [t.cat === 'route' && lieu ? lieu : t.etat, jourMs(t.t)].filter(Boolean).join(' · ');
  return (
    <LigneListe image={t.photo && Photo ? Photo(t.photo) : <SansPhoto/>} titre={[t.titre || tr('av.sansTitre'), t.taille].filter(Boolean).join(' · ')}
      sous={<><IconeV3 nom={ic}/><span>{sous}</span></>} valeur={t.prix || null} onClick={onToucher || null}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '' }}/>
  );
}

// La raison d'un colis « à vérifier », les MÊMES mots que la liste des points (src/natif/RetraitsPoints.jsx `MENTION`).
const MENTION_VERIF = { depasse: 'retraits.m.depasse', 'trop-long': 'retraits.m.tropLong', 'sans-code': 'retraits.m.sansCode', transporteur: 'retraits.m.transporteur', doute: 'retraits.m.doute', autre: 'retraits.m.autre' };

// Une rangée « à retirer » : la vignette (l'achat relié par identité, sinon le logo du transporteur), le titre, « Jusqu'au … » (la
// date LUE sur SA ligne), le code en plaque. Toute la rangée ouvre le comptoir des codes (le QR en grand, « Retiré »).
function RangeeCode({ c, l, Photo, nomTransp, onOuvrir, ordi = false, retirer = null }) {
  const [qrKo, setQrKo] = React.useState(false);
  const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]) || '';
  const nomT = transp ? nomTransp(transp) : '';
  const photo = (l && l.photo) || c.photo || '';
  const num = (l && l.num) || (c.x && c.x.num) || '';
  const prix = (l && l.prix) || c.prix || '';
  const titre = [num ? 'N°' + num : '', (l && l.titre) || c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre')), l && l.champs ? l.champs.taille : ''].filter(Boolean).join(' · ');
  // « À vérifier » : SA raison en mots (la même règle et les mêmes mots que la liste des points, `mentionVerif`), jamais proposé au retrait.
  const raison = c.compte ? '' : (mentionVerif(c.x) || 'autre');
  const sous = [!c.compte ? tr(MENTION_VERIF[raison] || MENTION_VERIF.autre) : c.limite ? tr('av3.jusquau', { date: jourCourt(c.limite) }) : tr('av.etat.auPoint'), ordi ? prix : ''].filter(Boolean).join(' · ');
  const code = codeLisible(c.code);
  // Le QR FOURNI (rien plutôt qu'une image cassée) : un petit carré ; le toucher ouvre le comptoir, où il est en grand avec « Retiré ».
  const qr = c.qr && !qrKo ? <span className="av3-qr" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null;
  const plaque = code ? <span className="av3-plaque" data-av-code={c.code}>{code}</span> : null;
  // Au téléphone : la plaque du code (le QR est dans le comptoir, d'un toucher) ; sans code, le QR en petit. À l'ordinateur : les deux.
  const valeur = ordi ? (plaque || qr ? <span className="av3-code-bloc">{plaque}{qr}</span> : null) : (plaque || qr);
  // Pas de photo prouvée (aucun achat relié par identité) : la case neutre à la chaussure (comme le Stock), jamais un logo vif.
  const image = photo && Photo ? Photo(photo) : <SansPhoto/>;
  // « Retiré » : à l'ordinateur au bout de la rangée (le geste du comptoir, annulable) ; au téléphone, dans le comptoir.
  const fin = ordi && retirer && c.compte ? (
    <button type="button" className="sb-touche av3-retire" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => retirer(c)}>
      <IconeV3 nom="coche" taille={15}/><span>{tr('retraits.g.retire')}</span>
    </button>) : null;
  return (
    <LigneListe image={image} titre={titre} sous={sous} onClick={onOuvrir} valeur={valeur} fin={fin}
      attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined }}/>
  );
}

// « Photos · Liste » à l'ordinateur : la capsule au bout de la rangée des plateformes (posée par la coque).
export function VueAchatsCapsule() {
  return <Capsule libelle={tr('av.vue.libelle')} valeur="photos" onChange={(v) => { if (v === 'liste') poserVueAchats('tableau'); }} className="av3-vue"
    options={[{ cle: 'photos', libelle: tr('av.vue.photos'), attrs: { 'data-av-vue-choix': 'photos' } }, { cle: 'liste', libelle: tr('av.vue.liste'), attrs: { 'data-av-vue-choix': 'liste' } }]}
    attrs={{ 'data-av-vue': 'photos' }}/>;
}

// ── L'ORDINATEUR « COMME KOPS » (8 déc. — Julien, captures de Kops : « regarde comment est la disposition ») ─────────────────
// Une rangée d'onglets de statut à compteurs (Toutes · Préparation · En livraison · À retirer · À valider · Terminées · Litige ·
// Annulées, puis À relier), puis UN tableau : Article (photo, titre, prix · compte) · Transporteur (logo, n° de suivi, lien) ·
// Point relais · Statut · Commandé le · gestes. AUCUN état deviné : l'onglet d'un achat est `ongletAchat` (src/achatsKops.js,
// posé par l'écran sur chaque ligne) ; « À retirer » = les colis COMPTÉS des points (la règle de la section, du widget — un
// seul nombre) : un achat que Vinted dit « au point » sans preuve d'arrivée reste « En livraison » (comme les tuiles).
// Les rangées « à retirer » gardent leurs gestes : la plaque du code, le QR fourni, « ✓ Retiré » ; la rangée ouvre le comptoir.
const ORDRE_K = ['toutes', 'preparation', 'livraison', 'retirer', 'valider', 'terminees', 'litige', 'annulees', 'averifier'];
const PASTILLE_K = { retirer: 'retirer', livraison: 'route', relier: 'relier' };

function CelluleCode({ c, retirer }) {
  const [qrKo, setQrKo] = React.useState(false);
  const code = codeLisible(c.code);
  return (
    <span className="akv-gestes-code">
      {code ? <span className="av3-plaque" data-av-code={c.code}>{code}</span> : null}
      {c.qr && !qrKo ? <span className="av3-qr" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null}
      {retirer && c.compte ? (
        <button type="button" className="sb-touche av3-retire" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + (c.titre || '')} onClick={() => retirer(c)}>
          <IconeV3 nom="coche" taille={15}/><span>{tr('retraits.g.retire')}</span>
        </button>) : null}
    </span>
  );
}

function TableauOrdi({ lignes, tuiles, duSite, aRetirer, verif, verifOuvert, setVerifOuvert, ligneDe, nRet, nRelier, Photo, toucher, ouvrirGuichet, retirer,
  nomTransp, nomPoint, outils, mots, tri, argentN, onCompte }) {
  const [onglet, setOnglet] = React.useState('');
  const [voir, setVoir] = React.useState(PAR_PAGE);
  React.useEffect(() => { const f = (e) => { if (e && e.detail === 'achats') setOnglet(''); }; window.addEventListener('vrm:onglet-retouche', f); return () => window.removeEventListener('vrm:onglet-retouche', f); }, []);
  const txPoint = new Set((aRetirer || []).map((c) => c.tx).filter(Boolean));
  const statutK = (k) => tr('av3.k.s.' + k);
  const rangees = [];
  // Les colis des points (comptés ; « à vérifier » seulement dépliés).
  for (const c of aRetirer || []) {
    if (!c.compte && !verifOuvert) continue;
    const l = ligneDe(c);
    const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]) || '';
    const raison = c.compte ? '' : (mentionVerif(c.x) || 'autre');
    rangees.push({ cle: 'p:' + c.cle, sorte: 'code', c, onglet: c.compte ? 'retirer' : 'averifier', t: l ? l.t : 0, photo: (l && l.photo) || c.photo || '', num: (l && l.num) || '',
      titre: (l && l.titre) || c.titre || (transp ? tr('retraits.longue.colisDe', { t: nomTransp(transp) || transp }) : tr('av.sansTitre')), prix: (l && l.prix) || c.prix || '', prixN: l ? l.prixNombre : null,
      compte: (l && l.compte) || '', transp: l && l.transporteur && l.transporteur.cle !== 'pas-dit' ? l.transporteur : transp ? { nom: nomTransp(transp) || transp } : null, suivi: l ? l.suivi : null,
      point: c.p ? nomPoint(c.p) : '', sousStatut: !c.compte ? tr(MENTION_VERIF[raison] || MENTION_VERIF.autre) : c.limite ? tr('av3.jusquau', { date: jourCourt(c.limite) }) : '',
      conv: l ? l.conv : '', ouvrir: () => ouvrirGuichet(c) });
  }
  // Les achats Vinted (chacun une fois : celui d'un colis au point est la rangée du point).
  for (const l of lignes || []) {
    const tx = String(l.cle);
    if (txPoint.has(tx) || !duSite({ site: 'vinted', compte: l.compte || '', compteCle: l.compteCle || '' })) continue;
    const onglet = l.onglet === 'retirer' ? 'livraison' : (ORDRE_K.includes(l.onglet) ? l.onglet : 'averifier');
    rangees.push({ cle: tx, sorte: 'ligne', l, onglet, t: l.t || 0, photo: l.photo || '', num: l.num || '', titre: l.titre || tr('av.sansTitre'), prix: l.prix || '', prixN: l.prixNombre,
      compte: l.compte || '', transp: l.transporteur && l.transporteur.cle !== 'pas-dit' ? l.transporteur : null, suivi: l.suivi || null, point: (l.point && l.point.nom) || '',
      sousStatut: l.onglet === 'retirer' ? tr('av.etat.aConfirmer') : '', conv: l.conv || '', ouvrir: toucher({ ligne: l }),
      attrs: { 'data-av-tuile': tx, 'data-av-cat': onglet === 'livraison' ? 'route' : onglet, 'data-av-tuile-site': 'vinted', 'data-av-tuile-compte': l.compteCle || '' } });
  }
  // Les autres sites (règle 11) : leurs achats en route, par LEUR identité.
  for (const t of tuiles || []) {
    if (!t.site || t.site === 'vinted' || !duSite(t) || !(t.cat === 'route' || t.cat === 'confirmer')) continue;
    rangees.push({ cle: t.cle, sorte: 'autre', onglet: 'livraison', t: t.t || 0, photo: t.photo || '', num: t.num || '', titre: t.titre || tr('av.sansTitre'), prix: t.prix || '', prixN: t.prixN,
      compte: t.compte || '', transp: null, suivi: null, point: '', sousStatut: nomPlateforme(t.site), conv: '', ouvrir: toucher(t),
      attrs: { 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site, 'data-av-tuile-compte': t.compteCle || '' } });
  }
  const relierTx = new Set((tuiles || []).filter((t) => t.cat === 'relier' && duSite(t)).map((t) => String(t.cle)));
  const trouve = (r) => !mots.length || mots.every((m) => [r.titre, r.num ? 'n°' + r.num : '', r.c && r.c.code, r.point, r.compte, r.suivi && r.suivi.n, r.attrs && r.attrs['data-av-tuile-site'] !== 'vinted' ? nomPlateforme(r.attrs['data-av-tuile-site']) : ''].join(' ').toLowerCase().includes(m));
  const comptes = {}; for (const k of ORDRE_K) comptes[k] = 0;
  for (const r of rangees) { if (r.onglet === 'averifier' && r.sorte === 'code') continue; comptes[r.onglet] += 1; if (r.onglet !== 'annulees') comptes.toutes += 1; }
  comptes.retirer = nRet == null ? null : nRet;
  comptes.relier = nRelier;
  const auto = nRet ? 'retirer' : 'toutes';
  const vue = onglet || auto;
  const choisir = (k) => { setOnglet(k); setVoir(PAR_PAGE); };
  const dans = rangees.filter((r) => (vue === 'toutes' ? r.onglet !== 'annulees' : vue === 'relier' ? r.sorte === 'ligne' && relierTx.has(r.cle) : vue === 'retirer' ? r.sorte === 'code' : r.onglet === vue) && trouve(r));
  const tries = [...dans].sort((a, b) => (a.sorte === 'code') !== (b.sorte === 'code') ? (a.sorte === 'code' ? -1 : 1)
    : tri === 'prix-haut' ? (b.prixN ?? -1) - (a.prixN ?? -1) : tri === 'prix-bas' ? (a.prixN ?? Infinity) - (b.prixN ?? Infinity) : (b.t || 0) - (a.t || 0));
  const nCommandes = rangees.filter((r) => r.sorte !== 'code' || r.c.compte).length;
  React.useEffect(() => { if (onCompte) onCompte(nCommandes); }, [nCommandes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const onglets = [...ORDRE_K.filter((k) => k !== 'averifier' || comptes.averifier > 0), 'relier'];
  const libK = (k) => (k === 'relier' ? tr('av3.k.relier') : tr('ak.onglet.' + k));
  const attrsSection = { 'data-av3': PASTILLE_K[vue] || vue, 'data-av': '', 'data-av-retirer': nRet == null ? '' : String(nRet), 'data-av-route': String(comptes.livraison), 'data-av-relier': String(nRelier), 'data-av3-ordi': 'kops' };
  return (
    <section className="av3 av3-ordi akv" {...attrsSection}>
      {outils}
      <div className="akv-onglets" role="tablist" aria-label={tr('ak.onglets')} data-akv-onglets="">
        {onglets.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={vue === k ? 'true' : 'false'} className={'akv-onglet' + (vue === k ? ' is-actif' : '')} onClick={() => choisir(k)}
            data-akv-onglet={k} data-akv-n={comptes[k] == null ? '' : String(comptes[k])} {...(PASTILLE_K[k] ? { 'data-av-pastille': PASTILLE_K[k], 'data-av-n': comptes[k] == null ? '' : String(comptes[k]) } : {})}>
            <span>{libK(k)}</span><b>{comptes[k] == null ? '—' : comptes[k]}</b>
          </button>
        ))}
      </div>
      {(vue === 'annulees' || vue === 'litige') && argentN ? <div className="akv-argent">{argentN}</div> : null}
      {vue === 'retirer' && verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
        onClick={() => setVerifOuvert((v) => !v)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null}
      <div className="av3-gauche akv-cadre">
        {tries.length ? (
          <table className="akv-table" data-akv-table={vue}>
            <thead><tr>
              <th scope="col">{tr('av3.k.article')}</th><th scope="col">{tr('av3.k.transporteur')}</th><th scope="col">{tr('av3.k.point')}</th>
              <th scope="col">{tr('av3.k.statut')}</th><th scope="col">{tr('ak.col.commande')}</th><th scope="col"><span className="akv-cache">{tr('ak.col.gestes')}</span></th>
            </tr></thead>
            <tbody data-av3-liste={PASTILLE_K[vue] || vue}>
              {tries.slice(0, voir).map((r) => {
                const c = r.c;
                const attrs = r.sorte === 'code' ? { 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': r.photo ? String(r.photo) : '',
                  'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': ligneDe(c) || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle,
                  'data-av-verif-raison': c.compte ? undefined : (mentionVerif(c.x) || 'autre') } : (r.attrs || {});
                const statut = r.sorte === 'code' && !c.compte ? 'averifier' : r.onglet;
                return (
                  <tr key={r.cle} className="akv-rangee n-v3-ligne" data-akv-statut={statut} {...attrs}>
                    <td className="akv-art">
                      <button type="button" className="akv-ouvrir" onClick={r.ouvrir || undefined} disabled={!r.ouvrir}>
                        <span className="n-v3-vignette">{r.photo && Photo ? Photo(r.photo) : <SansPhoto/>}</span>
                        <span className="akv-art-textes">
                          <span className="akv-titre">{[r.num ? 'N°' + r.num : '', r.titre].filter(Boolean).join(' · ')}</span>
                          <span className="akv-sous n-v3-ligne-sous">{r.prix ? <span>{r.prix}</span> : null}{r.compte ? <span className="akv-compte"><IconeV3 nom="personne" taille={12}/>{r.compte}</span> : null}{r.sorte === 'code' && r.sousStatut ? <span>{r.sousStatut}</span> : null}</span>
                        </span>
                      </button>
                    </td>
                    <td className="akv-transp">{r.transp || r.suivi ? (
                      <span className="akv-transp-in">
                        {r.transp && r.transp.logo ? <span className="akv-logo" aria-hidden="true">{r.transp.logo}</span> : null}
                        <span className="akv-suivi" title={r.transp ? r.transp.nom : ''}>{r.suivi && r.suivi.n ? r.suivi.n : (r.transp ? r.transp.nom : '')}</span>
                        {r.suivi && r.suivi.lien ? <a className="akv-lien" href={r.suivi.lien} target="_blank" rel="noopener noreferrer" aria-label={tr('av3.k.suivre', { n: r.suivi.n })}><IconeV3 nom="externe" taille={13}/></a> : null}
                      </span>) : <span className="akv-rien">—</span>}</td>
                    <td className="akv-point">{r.point ? <span className="akv-point-in"><IconeV3 nom="epingle" taille={13}/><span>{r.point}</span></span> : <span className="akv-rien">—</span>}</td>
                    <td className="akv-statut"><span className="akv-pilule" data-akv-pilule={statut}>{statut === 'terminees' ? <IconeV3 nom="coche" taille={12}/> : null}{statutK(statut)}</span>
                      {r.sorte !== 'code' && r.sousStatut ? <span className="akv-statut-sous">{r.sousStatut}</span> : null}</td>
                    <td className="akv-date">{r.t ? jourCourt(r.t) : <span className="akv-rien">—</span>}</td>
                    <td className="akv-gestes">{r.sorte === 'code' ? <CelluleCode c={c} retirer={retirer}/> : r.conv ? (
                      <a className="akv-rond" href={r.conv} target="_blank" rel="noopener noreferrer" aria-label={tr('ak.messageVendeur')}><IconeV3 nom="message" taille={15}/></a>) : null}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <p className="av3-vide" data-av-vide="">{mots.length ? tr('av.rienIci') : tr('ak.videOnglet')}</p>}
        {tries.length > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, tries.length - voir) })}</Pilule></div> : null}
      </div>
    </section>
  );
}

export default function AchatsV3({ tuiles, duSite, nRoute, nRelier, nRetirer, vintedVu, groupesPoints, aRetirer, lignes, nomTransp, nomPoint, Logo,
  Photo, toucher, ouvrirGuichet, q, setQ, tri, setTri, ordi = false, argent = null, rembourses = null, retirer = null }) {
  const [choix, setChoix] = React.useState('');   // '' : la première case qui a quelque chose
  const [voir, setVoir] = React.useState(PAR_PAGE);
  const [verifOuvert, setVerifOuvert] = React.useState(false);
  // Retoucher l'onglet Achats revient à la première case (comme les autres onglets reviennent en haut).
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === 'achats') setChoix(''); };
    window.addEventListener('vrm:onglet-retouche', f); return () => window.removeEventListener('vrm:onglet-retouche', f);
  }, []);

  const nRet = vintedVu ? nRetirer : null;
  const auto = nRet ? 'retirer' : nRoute ? 'route' : nRelier ? 'relier' : 'retirer';
  const vue = choix || auto;
  const choisir = (v) => { setChoix(v); setVoir(PAR_PAGE); };

  const vus = tuiles.filter(duSite);
  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const trouve = (t) => !mots.length || mots.every((m) => [t.titre, t.taille, t.num ? 'n°' + t.num : '', t.code, t.ligne && t.ligne.point && t.ligne.point.nom, t.site ? nomPlateforme(t.site) : ''].join(' ').toLowerCase().includes(m));
  const trier = (l) => [...l].sort((a, b) => (tri === 'prix-haut' ? (b.prixN ?? -1) - (a.prixN ?? -1) : tri === 'prix-bas' ? (a.prixN ?? Infinity) - (b.prixN ?? Infinity) : (b.t || 0) - (a.t || 0)));
  const route = trier(vus.filter((t) => (t.cat === 'route' || t.cat === 'confirmer') && trouve(t)));
  const relier = trier(vus.filter((t) => t.cat === 'relier' && trouve(t)));

  // À retirer, par point : les colis COMPTÉS (et « à vérifier », dépliés) de chaque point, dans l'ordre point · transporteur.
  const parCle = new Map((aRetirer || []).map((c) => [c.x, c]));
  const ligneDe = (c) => (c.tx ? (lignes || []).find((x) => String(x.cle) === c.tx) || null : null);
  const voitCode = (c) => !mots.length || mots.every((m) => [c.titre, c.code, c.p && c.p.nom, (ligneDe(c) || {}).titre].join(' ').toLowerCase().includes(m));
  const points = vintedVu ? (groupesPoints || []).map((g) => {
    const tous = g.colis.map((x) => parCle.get(x)).filter(Boolean);
    return { g, l: tous.filter((c) => (c.compte || verifOuvert) && voitCode(c)), n: tous.filter((c) => c.compte).length, nom: g.inconnu ? tr('retraits.tri.pointInconnu') : nomPoint(g.p) };
  }) : [];
  // Sous le nom du point, en gris : la ville (quand le nom ne la dit pas) · le(s) transporteur(s) de SES colis.
  const sousPoint = (g) => { if (g.inconnu || !g.p) return '';
    const v = g.p.ville && g.p.nom && !String(g.p.nom).includes(g.p.ville) ? g.p.ville : '';
    const t = [...new Set((g.transporteurs || []).map((o) => o.transp).filter(Boolean).map((k) => nomTransp(k) || k))].join(', ');
    return [v, t].filter(Boolean).join(' · '); };
  const verif = vintedVu ? (aRetirer || []).filter((c) => !c.compte) : [];

  const liste = (l, cle) => (l.length ? (
    <ListeGroupee attrs={{ 'data-av3-liste': cle, 'data-av-grille': String(l.length) }}>
      {l.slice(0, voir).map((t) => <RangeeAchat key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)}/>)}
    </ListeGroupee>
  ) : null);
  const plus = (n) => (n > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, n - voir) })}</Pilule></div> : null);
  const vide = (cle) => <p className="av3-vide" data-av-vide="">{mots.length ? tr('av.rienIci') : tr(cle)}</p>;

  const libTri = { recent: tr('av.tri.recent'), 'prix-haut': tr('av.tri.prixHaut'), 'prix-bas': tr('av.tri.prixBas') };
  const optionsTri = [{ cle: 'recent', libelle: libTri.recent }, { cle: 'prix-haut', libelle: libTri['prix-haut'] }, { cle: 'prix-bas', libelle: libTri['prix-bas'] }];

  const compteurs = (
    <Compteurs libelle={tr('av3.etapes')} valeur={vue} onChange={choisir} ligne={ordi} className="av3-compteurs"
      options={[
        { cle: 'retirer', libelle: tr('av.p.retirer'), n: nRet, attrs: { 'data-av-pastille': 'retirer', 'data-av-n': nRet == null ? '' : String(nRet), 'data-v3-achats': 'retirer' } },
        { cle: 'route', libelle: tr('av.p.route'), n: nRoute, attrs: { 'data-av-pastille': 'route', 'data-av-n': String(nRoute) } },
        { cle: 'relier', libelle: tr('av.p.relier'), n: nRelier, attrs: { 'data-av-pastille': 'relier', 'data-av-n': String(nRelier) } },
      ]}/>
  );
  const recherche = (
    <label className="av3-cherche">
      <IconeV3 nom="loupe" taille={16}/>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('av3.chercher')} aria-label={tr('av.chercher')} autoComplete="off" data-av-cherche=""/>
    </label>
  );
  const outils = ordi ? (
    <div className="av3-outils av3-outils-ordi" data-av3-outils="">
      {recherche}
      <PiluleMenu libelle={libTri[tri] || libTri.recent} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-tri" attrs={{ 'data-av-tri': tri }}/>
    </div>
  ) : (
    <>
      {compteurs}
      <div className="av3-outils" data-av3-outils="">
        {recherche}
        <PiluleMenu rond icone={<IconeV3 nom="lignes" taille={16}/>} libelle={tr('av.trierPar') + ' · ' + (libTri[tri] || libTri.recent)} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-rond" attrs={{ 'data-av-tri': tri }}/>
        <Pilule rond icone={<IconeV3 nom="grille" taille={16}/>} libelle={tr('av3.vueListe')} onClick={() => poserVueAchats('tableau')} className="av3-rond" attrs={{ 'data-av-vue-choix': 'liste' }}/>
      </div>
    </>
  );

  const retirerL = (
    <>
      {points.map(({ g, l, n, nom }) => (l.length ? (
        <div key={g.cle} className="av3-groupe" data-av-point={g.cle} data-av-point-nom={nom}>
          <div className="av3-point"><IconeV3 nom="epingle" taille={15}/><span className="av3-point-nom">{nom}</span><span className="av3-point-n">{n}</span></div>
          {sousPoint(g) ? <p className="av3-point-sous" data-av-point-sous="">{sousPoint(g)}</p> : null}
          <ListeGroupee attrs={{ 'data-av3-liste': 'retirer' }}>
            {l.map((c) => <RangeeCode key={c.cle} c={c} l={ligneDe(c)} Photo={Photo} nomTransp={nomTransp} onOuvrir={() => ouvrirGuichet(c)} ordi={ordi} retirer={retirer}/>)}
          </ListeGroupee>
        </div>
      ) : null))}
      {verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
        onClick={() => setVerifOuvert((v) => !v)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null}
      {!points.some((p) => p.l.length) && !verif.length ? vide('av3.rienRetirer') : null}
    </>
  );
  const listeVue = vue === 'retirer' ? retirerL
    : vue === 'route' ? (route.length ? <>{liste(route, 'route')}{plus(route.length)}</> : vide('av3.rienRoute'))
      : (relier.length ? <>{liste(relier, 'relier')}{plus(relier.length)}</> : vide('av3.rienRelier'));

  const enVue = (cle) => { setChoix('retirer'); setTimeout(() => { try { const el = document.querySelector(`[data-av-point="${String(cle).replace(/["\\]/g, '')}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 30); };
  const avecColis = points.filter((p) => p.n > 0);
  const pointsCarte = ordi && avecColis.length ? (
    <div className="av3-carte av3-points-carte" data-av3-points="">
      <h3 className="av3-carte-titre">{tr('pr.titre')}</h3>
      {avecColis.map(({ g, n, nom }) => (
        <button key={g.cle} type="button" className="av3-point-ligne" onClick={() => enVue(g.cle)} aria-label={tr('av3.pointsVoir') + ' · ' + nom} data-av3-point-ligne={g.cle}>
          <span>{nom}</span><b>{n}</b>
        </button>
      ))}
    </div>
  ) : null;
  const argentN = argent ? argent({ ordi }) : null;
  // « Achats · N commandes · à jour … » : le nombre du tableau, dit à la tête (src/achats/PucesAchats.jsx) — une mémoire de la page.
  const publierNCommandes = React.useCallback((n) => { try { window.__vrmAchatsN = n; window.dispatchEvent(new CustomEvent('vrm:achats-n', { detail: n })); } catch (_) { /* rien */ } }, []);
  const attrsSection = { 'data-av3': vue, 'data-av': '', 'data-av-retirer': nRet == null ? '' : String(nRet), 'data-av-route': String(nRoute), 'data-av-relier': String(nRelier) };

  if (ordi) return <TableauOrdi lignes={lignes} tuiles={tuiles} duSite={duSite} aRetirer={vintedVu ? aRetirer : []} verif={verif} verifOuvert={verifOuvert} setVerifOuvert={setVerifOuvert}
    ligneDe={ligneDe} nRet={nRet} nRelier={nRelier} Photo={Photo} toucher={toucher} ouvrirGuichet={ouvrirGuichet} retirer={retirer} nomTransp={nomTransp} nomPoint={nomPoint}
    outils={outils} mots={mots} tri={tri} argentN={argentN} onCompte={publierNCommandes}/>;
  return (
    <section className="av3" {...attrsSection}>
      {outils}
      {listeVue}
      {rembourses}
      {argentN ? <div className="av3-bas">{argentN}</div> : null}
    </section>
  );
}
