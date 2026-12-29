// ── src/favorisPilote/Centre.jsx — LES FAVORIS : TOUT VOIR, MIEUX CHOISIR (17 déc., lot favoris-app-17dec) ──────────────────────
// Julien (17 déc.) : « qu'on puisse voir absolument tout depuis l'application. On doit pouvoir mieux sélectionner pour envoyer
// des messages aux favoris », téléphone et ordinateur.
//   · Ordinateur (≥ 1100) : TROIS VOLETS — filtres | liste | détail (comme Mail sur Mac).
//   · Téléphone : la liste ; « Filtres » ouvre une feuille ; toucher une rangée ouvre son détail en feuille ; la case à gauche
//     choisit (comme « Sélectionner » de Mail) ; la barre du bas dit « N choisis · Écrire ».
// UNE VUE, aucune règle : tout vient de ./centre.js (personnes, articles, filtres, sélection) ; rien ne part d'ici — « Écrire »
// ouvre la feuille ./FeuilleEcrire.jsx, qui dépose la commande de l'écran (PiloteFavoris `lancer`) après SON toucher.
// Les autres sites : des NOMBRES, et « pas fourni par <site> » pour qui — jamais une personne inventée.
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Vignette, Segmente, Feuille, ChampRecherche, LogoSite, Bouton, Pourquoi, Vide } from '../natif/index.js';
import { FC_FILTRES_DEFAUT, FC_MAX, FC_SITES, filtrerPersonnes, filtrerArticles, articlesFavoris, basculerChoix, toutSelectionner, choisirArticle, gesteRaison } from './centre.js';
import { heureCourte } from './pilote.js';
import { allerOnglet } from '../guides/premiereFois.js';   // (22 déc.) un écran vide mène au geste
import { MarqueNouveau } from '../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : un favori capté pas encore vu

const PAGE = 40;
const NOM_SITE = { vinted: 'Vinted', vestiaire: 'Vestiaire Collective', leboncoin: 'Leboncoin', ebay: 'eBay' };
const euros = (n) => (n == null ? '' : `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €`);
const depuisTexte = (t, maintenant) => {
  if (!(t > 0)) return '';
  const m = Math.max(0, Math.round((maintenant - t) / 60000));
  return m < 60 ? tr('v4.fav.min', { n: m }) : m < 1440 ? tr('v4.fav.h', { n: Math.round(m / 60) }) : tr('v4.fav.j', { n: Math.round(m / 1440) });
};

// Le geste conseillé, une clé par geste (liste fermée : GESTES de centre.js).
function gesteTexte(g) {
  const t = { onglet: tr('fc.geste.onglet'), extension: tr('fc.geste.extension'), texte: tr('fc.geste.texte'), attendre: tr('fc.geste.attendre'),
    relancer: tr('fc.geste.relancer'), telephone: tr('fc.geste.telephone'), plancher: tr('fc.geste.plancher'), regarder: tr('fc.geste.regarder'),
    offreMain: tr('fc.geste.offreMain'), repondre: tr('fc.geste.repondre'), rien: tr('fc.geste.rien') };
  return t[g] || t.regarder;
}

// L'état du message d'UNE personne, en mots courts (une ligne) — et son ton (neutre, ou « fait » vert pour un envoyé relu).
export function etatMessage(x, maintenant) {
  if (!x) return { texte: '', ton: 'neutre' };
  if (x.etat === 'envoye') return { texte: tr('fc.msg.envoye', { heure: heureCourte(x.heure) || '—' }), ton: 'fait' };
  if (x.etat === 'cours') return { texte: tr('fc.msg.cours'), ton: 'neutre' };
  if (x.etat === 'attente') return { texte: x.vers && x.vers > maintenant ? tr('fc.msg.fileVers', { heure: heureCourte(x.vers) }) : tr('fc.msg.file'), ton: 'neutre' };
  if (x.etat === 'pas') return { texte: tr('fc.msg.pas'), ton: 'neutre' };
  if (x.etat === 'deja') return { texte: tr('fc.msg.deja'), ton: 'neutre' };
  if (x.etat === 'verifier') return { texte: tr('fc.msg.verifier'), ton: 'neutre' };
  if (x.etat === 'indispo') return { texte: tr('fc.msg.indispo'), ton: 'neutre' };
  if (x.etat === 'exclu') return { texte: tr('fc.msg.exclu'), ton: 'neutre' };   // (28 déc., lot exclus)
  return { texte: tr('fc.msg.jamais'), ton: 'neutre' };
}
const raisonTexte = (r) => { if (!r) return ''; const k = 'fav.bilan.r.' + r, s = 'fav.bilan.s.' + r; const a = tr(k); if (a !== k) return a; const b = tr(s); return b !== s ? b : tr('fav.bilan.r.autre'); };

function Filtres({ f, poser, comptesNoeud, articles, compte, Icon }) {
  const choixSite = [{ cle: 'tous', libelle: tr('fc.f.tous') }, ...FC_SITES.map((s) => ({ cle: s, libelle: NOM_SITE[s], attrs: { 'data-fc-site': s } }))];
  return (
    <div className="vfc-filtres" data-fc-filtres="">
      {comptesNoeud ? <Groupe titre={tr('fc.f.compte')} nu>{comptesNoeud}</Groupe> : compte ? <Groupe titre={tr('fc.f.compte')} nu><p className="vfc-compte-seul">{compte}</p></Groupe> : null}
      <Groupe titre={tr('fc.f.site')}>
        {choixSite.map((o) => <Rangee key={o.cle} titre={o.libelle} icone={o.cle === 'tous' ? <Icon name="heart" size={18}/> : <LogoSite site={o.cle} taille={20}/>} fin={f.site === o.cle ? 'coche' : null}
          onClick={() => poser({ site: o.cle, article: '' })} attrs={{ 'data-fc-filtre-site': o.cle, 'aria-pressed': f.site === o.cle ? 'true' : 'false' }}/>)}
      </Groupe>
      <Groupe titre={tr('fc.f.depuis')} nu>
        <Segmente libelle={tr('fc.f.depuis')} valeur={f.depuis} onChange={(v) => poser({ depuis: v })} forme="pilules"
          options={[{ cle: 'tout', libelle: tr('fc.f.d.tout') }, { cle: 'h24', libelle: tr('fc.f.d.h24') }, { cle: 'j7', libelle: tr('fc.f.d.j7') }, { cle: 'j30', libelle: tr('fc.f.d.j30') }].map((o) => ({ ...o, attrs: { 'data-fc-depuis': o.cle } }))}/>
      </Groupe>
      <Groupe titre={tr('fc.f.ecrit')} nu>
        <Segmente libelle={tr('fc.f.ecrit')} valeur={f.ecrit} onChange={(v) => poser({ ecrit: v })} forme="pilules"
          options={[{ cle: 'tous', libelle: tr('fc.f.e.tous') }, { cle: 'non', libelle: tr('fc.f.e.non') }, { cle: 'oui', libelle: tr('fc.f.e.oui') }].map((o) => ({ ...o, attrs: { 'data-fc-ecrit': o.cle } }))}/>
      </Groupe>
      <Groupe titre={tr('fc.f.prix')} nu>
        <div className="vfc-prix">
          <label className="vfc-prix-champ"><span>{tr('fc.f.prixDe')}</span><input type="text" inputMode="decimal" value={f.prixMin == null ? '' : String(f.prixMin)} data-fc-prix="min" aria-label={tr('fc.f.prixDe')}
            onChange={(e) => { const v = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); poser({ prixMin: v === '' ? null : v }); }}/><span aria-hidden="true">€</span></label>
          <label className="vfc-prix-champ"><span>{tr('fc.f.prixA')}</span><input type="text" inputMode="decimal" value={f.prixMax == null ? '' : String(f.prixMax)} data-fc-prix="max" aria-label={tr('fc.f.prixA')}
            onChange={(e) => { const v = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); poser({ prixMax: v === '' ? null : v }); }}/><span aria-hidden="true">€</span></label>
        </div>
      </Groupe>
      {articles.length > 1 ? (
        <Groupe titre={tr('fc.f.article')}>
          <Rangee titre={tr('fc.f.tousArticles')} fin={!f.article ? 'coche' : null} onClick={() => poser({ article: '' })} attrs={{ 'data-fc-filtre-article': '' }}/>
          {articles.slice(0, 12).map((a) => <Rangee key={a.cle} titre={a.titre || '—'} vignette={<Vignette src={a.photo} taille={44} icone={<LogoSite site={a.site || 'vinted'} taille={20}/>}/>} valeur={nombre(a.favoris)} fin={f.article === a.cle ? 'coche' : null}
            onClick={() => poser({ article: f.article === a.cle ? '' : a.cle })} attrs={{ 'data-fc-filtre-article': a.cle }}/>)}
        </Groupe>
      ) : null}
      {JSON.stringify({ ...f, q: '' }) !== JSON.stringify({ ...FC_FILTRES_DEFAUT, q: '' }) ? (
        <div className="vfc-raz"><button type="button" className="sb-lien vfc-lien" data-fc-raz="" onClick={() => poser({ ...FC_FILTRES_DEFAUT, q: f.q })}>{tr('fc.f.raz')}</button></div>
      ) : null}
    </div>
  );
}

// Le DÉTAIL d'une personne : qui, quand, l'article, le message (état, raison, geste), l'offre et son résultat.
function DetailPersonne({ x, maintenant, Icon, coche, onCoche, porte }) {
  const m = etatMessage(x, maintenant);
  const geste = x.raison ? gesteRaison(x.raison) : '';
  return (
    <div className="vfc-detail" data-fc-detail={x.cle} data-fc-detail-etat={x.etat}>
      <div className="vfc-detail-tete">
        <Vignette src={x.photo} taille={64} icone={<LogoSite site={x.site || 'vinted'} taille={24}/>}/>
        <div className="vfc-detail-noms"><p className="vfc-detail-titre">{x.titre || '—'}</p><p className="vfc-detail-sous">{[x.num ? 'N° ' + x.num : '', euros(x.prix)].filter(Boolean).join(' · ')}</p></div>
      </div>
      <Groupe>
        <Rangee titre={tr('fc.d.qui')} valeur={x.pseudo ? '@' + x.pseudo : '—'} icone={<LogoSite site={x.site} taille={20}/>} attrs={{ 'data-fc-d': 'qui' }}/>
        <Rangee titre={tr('fc.d.quand')} valeur={x.recu ? depuisTexte(x.recu, maintenant) : '—'} icone={<Icon name="heart" size={18}/>} attrs={{ 'data-fc-d': 'quand' }}/>
        <Rangee titre={tr('fc.d.message')} valeur={m.texte} icone={<Icon name="send" size={18}/>} attrs={{ 'data-fc-d': 'message', 'data-fc-ton': m.ton }}/>
        {x.raison ? <Rangee titre={tr('fc.d.pourquoi')} sousTitre={raisonTexte(x.raison)} sousLignes={2} icone={<Icon name="info" size={18}/>} attrs={{ 'data-fc-d': 'raison', 'data-fc-raison': x.raison }}/> : null}
        {geste ? <Rangee titre={tr('fc.d.geste')} sousTitre={gesteTexte(geste)} sousLignes={2} icone={<Icon name="check" size={18}/>} attrs={{ 'data-fc-d': 'geste', 'data-fc-geste': geste }}/> : null}
        <Rangee titre={tr('fc.d.offre')} valeur={x.offreFaite ? tr('fc.d.offreFaite') : x.offre ? tr('fc.d.offrePrevue', { prix: euros(x.offre) }) : '—'} icone={<Icon name="tag" size={18}/>} attrs={{ 'data-fc-d': 'offre' }}/>
        <Rangee titre={tr('fc.d.resultat')} valeur={x.resultat ? tr('fc.res.' + x.resultat) : '—'} icone={<Icon name="chat" size={18}/>} attrs={{ 'data-fc-d': 'resultat', 'data-fc-resultat': x.resultat || 'passu' }}/>
      </Groupe>
      {x.cochable ? (
        <div className="vfc-detail-geste">
          <Bouton variante="teinte" ajuste icone={<Icon name={coche ? 'check' : 'plus'} size={18}/>} indisponible={!!porte} onClick={() => onCoche(x)} attrs={{ 'data-fc-choisir': x.cle, 'aria-pressed': coche ? 'true' : 'false' }}>
            {coche ? tr('fc.d.choisi') : tr('fc.d.choisir')}
          </Bouton>
        </div>
      ) : null}
      {!x.resultat && (x.etat === 'envoye' || x.etat === 'deja') ? <Pourquoi attrs={{ 'data-fc-pourquoi': 'resultat' }}>{tr('fc.d.resultatPourquoi')}</Pourquoi> : null}
    </div>
  );
}
// Le DÉTAIL d'un article : ses personnes (Vinted), ou ses NOMBRES (les autres sites) et ce qu'on peut y faire.
function DetailArticle({ a, maintenant, Icon, choix, onCoche, onChoisirArticle, ouvrirSite, porte }) {
  const pasQui = a.site !== 'vinted';
  return (
    <div className="vfc-detail" data-fc-detail={a.cle} data-fc-detail-site={a.site}>
      <div className="vfc-detail-tete">
        <Vignette src={a.photo} taille={64} icone={<LogoSite site={a.site || 'vinted'} taille={24}/>}/>
        <div className="vfc-detail-noms"><p className="vfc-detail-titre">{a.titre || '—'}</p><p className="vfc-detail-sous">{[NOM_SITE[a.site], a.num ? 'N° ' + a.num : '', euros(a.prix)].filter(Boolean).join(' · ')}</p></div>
      </div>
      <Groupe>
        <Rangee titre={tr('fc.d.favoris')} valeur={nombre(a.favoris)} icone={<LogoSite site={a.site} taille={20}/>} attrs={{ 'data-fc-d': 'favoris' }}/>
        {a.site === 'vestiaire' && a.prevenues != null ? <Rangee titre={tr('fc.d.prevenues')} valeur={nombre(a.prevenues)} icone={<Icon name="send" size={18}/>} attrs={{ 'data-fc-d': 'prevenues' }}/> : null}
        {pasQui ? <Rangee titre={tr('fc.d.qui')} sousTitre={a.qui === 'navigateur' ? tr('fc.qui.navigateur') : tr('fc.qui.pasFourni', { site: NOM_SITE[a.site] })} sousLignes={2} icone={<Icon name="info" size={18}/>} attrs={{ 'data-fc-d': 'qui', 'data-fc-qui': a.qui }}/> : null}
      </Groupe>
      {pasQui ? (
        <div className="vfc-detail-geste">
          <Bouton variante="teinte" ajuste icone={<Icon name="chevron" size={18}/>} onClick={() => ouvrirSite(a.site)} attrs={{ 'data-fc-ouvrir-site': a.site }}>{tr('fc.d.ouvrir.' + a.site)}</Bouton>
        </div>
      ) : (
        <>
          {a.aEcrire ? <div className="vfc-detail-geste"><Bouton variante="teinte" ajuste icone={<Icon name="check" size={18}/>} indisponible={!!porte} onClick={() => onChoisirArticle(a)} attrs={{ 'data-fc-choisir-article': a.cle }}>{tr('fc.d.choisirArticle', { n: Math.min(a.aEcrire, FC_MAX) })}</Bouton></div> : null}
          <Groupe titre={tr('fc.d.personnes', { n: a.personnes.length })}>
            {a.personnes.slice(0, 60).map((x) => { const m = etatMessage(x, maintenant); const c = choix.has(x.cle);
              return <Rangee key={x.cle} titre={x.pseudo ? '@' + x.pseudo : '—'} sousTitre={[depuisTexte(x.recu, maintenant), m.texte].filter(Boolean).join(' · ')}
                selection={x.cochable ? { cochee: c, onChange: () => onCoche(x), libelle: tr('fc.l.choisirPersonne', { qui: x.pseudo || x.id }), indisponible: !!porte } : null}
                attrs={{ 'data-fc-personne': x.cle, 'data-fc-etat': x.etat }}/>; })}
          </Groupe>
        </>
      )}
    </div>
  );
}

export default function Centre({ personnes, autres, lecture = false, pasSu = false, autresLus, choix, poserChoix, porte = '', ordinateur = false, maintenant = Date.now(),
  comptesNoeud = null, compte = '', onEcrire, ouvrirSite = () => {}, Icon, haut = null }) {
  const [f, setF] = React.useState({ ...FC_FILTRES_DEFAUT });
  const [vue, setVue] = React.useState('personnes');
  const [ouvert, setOuvert] = React.useState('');           // la clé de la rangée ouverte (détail)
  const [filtresOuverts, setFiltresOuverts] = React.useState(false);
  const [montre, setMontre] = React.useState(PAGE);
  const [avis, setAvis] = React.useState('');               // une phrase courte après un geste de sélection (« 25 laissés pour après »)
  const poser = (p) => { setF((x) => ({ ...x, ...p })); setMontre(PAGE); };
  const tousArticles = React.useMemo(() => articlesFavoris(personnes, autres), [personnes, autres]);
  const visibles = React.useMemo(() => filtrerPersonnes(personnes, f, maintenant), [personnes, f, maintenant]);
  const articles = React.useMemo(() => filtrerArticles(tousArticles, f, visibles), [tousArticles, f, visibles]);
  const cochablesVisibles = visibles.filter((x) => x.cochable).length;
  const nChoisis = [...choix].filter((k) => personnes.some((x) => x.cle === k && x.cochable)).length;
  const dire = (t) => { setAvis(t); };
  const coche = (x) => {
    const r = basculerChoix(choix, x);
    poserChoix(r.choix);
    dire(r.refus === 'plein' ? tr('fc.sel.plein', { n: FC_MAX }) : r.refus === 'autreCompte' ? tr('fc.sel.autreCompte') : '');
  };
  const toutPrendre = () => {
    if (nChoisis) { poserChoix(new Set()); dire(''); return; }
    const r = toutSelectionner(visibles, new Set());
    poserChoix(r.choix);
    dire(r.restent > 0 ? tr('fc.sel.restent', { n: r.restent, max: FC_MAX }) : '');
  };
  const prendreArticle = (a) => { const r = choisirArticle(a, choix); poserChoix(r.choix); dire(r.restent > 0 ? tr('fc.sel.restent', { n: r.restent, max: FC_MAX }) : ''); };
  // La rangée ouverte, retrouvée dans les données à jour (jamais une copie figée).
  const ouvertP = ouvert ? personnes.find((x) => x.cle === ouvert) : null;
  const ouvertA = ouvert && !ouvertP ? tousArticles.find((a) => a.cle === ouvert) : null;
  // 29 déc. (revue favoris) la personne ou l'article ouvert a disparu de la liste relue : la feuille se ferme ET `ouvert` est remis
  // à zéro (sinon elle se rouvrait seule au retour de la même clé).
  React.useEffect(() => { if (ouvert && !ouvertP && !ouvertA && !lecture) setOuvert(''); }, [ouvert, ouvertP, ouvertA, lecture]);
  const detail = ouvertP ? <DetailPersonne x={ouvertP} maintenant={maintenant} Icon={Icon} coche={choix.has(ouvertP.cle)} onCoche={coche} porte={porte}/>
    : ouvertA ? <DetailArticle a={ouvertA} maintenant={maintenant} Icon={Icon} choix={choix} onCoche={coche} onChoisirArticle={prendreArticle} ouvrirSite={ouvrirSite} porte={porte}/> : null;

  // Les autres sites en une ligne chacun (vue Personnes) : le nombre lu, « qui » pas fourni.
  // 29 déc. (revue favoris) le nombre d'une ligne = ce que la liste ouverte contiendra : compté sur les articles QUI PASSENT les
  // filtres (prix, recherche, « déjà écrit », « depuis ») ; un site que les filtres excluent entièrement n'a pas de ligne.
  const parSite = {}, parSiteTous = {};
  const articlesFiltresSites = filtrerArticles(tousArticles.filter((a) => a.site !== 'vinted'), { ...f, site: 'tous', article: '' });
  for (const a of articlesFiltresSites) { const s = parSite[a.site] || (parSite[a.site] = { favoris: 0, articles: 0 }); s.favoris += a.favoris; s.articles += 1; }
  for (const a of tousArticles) if (a.site !== 'vinted') parSiteTous[a.site] = true;
  // « 0 » seulement si des nombres ont été LUS et valent tous 0 ; aucun nombre lu (Leboncoin ne le donne pas dans « Mes annonces ») ⇒ « — ».
  const chiffresLus = {};
  for (const o of autres || []) if (o && o.site && o.favoris != null && o.favoris !== '' && Number.isFinite(Number(o.favoris))) chiffresLus[o.site] = (chiffresLus[o.site] || 0) + 1;
  const lignesSites = ['vestiaire', 'leboncoin', 'ebay'].filter((s) => (f.site === 'tous' || f.site === s) && !(parSiteTous[s] && !parSite[s]));

  const ligneP = (x) => {
    const m = etatMessage(x, maintenant); const c = choix.has(x.cle);
    return <Rangee key={x.cle} vignette={<Vignette src={x.photo} taille={44} icone={<LogoSite site={x.site || 'vinted'} taille={20}/>}/>} titre={<><MarqueNouveau genre="favoris" id={x.cle} t={x.recu}/>{x.pseudo ? '@' + x.pseudo : (x.titre || '—')}</>} sousTitre={[x.titre && x.pseudo ? x.titre : '', depuisTexte(x.recu, maintenant)].filter(Boolean).join(' · ')}
      valeur={m.texte} detailValeur={euros(x.prix)} selectionnee={ouvert === x.cle} onClick={() => setOuvert(x.cle)}
      selection={x.cochable ? { cochee: c, onChange: () => coche(x), libelle: tr('fc.l.choisirPersonne', { qui: x.pseudo || x.id }), indisponible: !!porte } : null}
      attrs={{ 'data-fc-personne': x.cle, 'data-fc-etat': x.etat, 'data-fc-coche': x.cochable ? (c ? 'oui' : 'non') : undefined, 'data-fc-sans-case': x.cochable ? undefined : '', 'data-fc-ton': m.ton,
        'data-fp-rangee': x.id, 'data-fp-etat': x.etat, 'data-fp-coche': x.cochable ? (c ? 'oui' : 'non') : undefined }}/>;
  };
  const ligneA = (a) => (
    <Rangee key={a.cle} vignette={<Vignette src={a.photo} taille={44} icone={<LogoSite site={a.site || 'vinted'} taille={20}/>}/>} titre={a.titre || '—'} lignes={1}
      sousTitre={[NOM_SITE[a.site], a.site === 'vinted' ? tr('fc.l.aEcrire', { n: a.aEcrire }) : (a.qui === 'navigateur' ? tr('fc.qui.court.navigateur') : tr('fc.qui.court.pasFourni'))].filter(Boolean).join(' · ')}
      valeur={tr('fc.l.favoris', { n: a.favoris })} selectionnee={ouvert === a.cle} onClick={() => setOuvert(a.cle)} fin="chevron"
      attrs={{ 'data-fc-article': a.cle, 'data-fc-site': a.site, 'data-fc-favoris': String(a.favoris) }}/>
  );
  const liste = vue === 'personnes' ? visibles : articles;
  const vide = !lecture && !liste.length && !(vue === 'personnes' && lignesSites.some((s) => parSite[s]));
  const barreOutils = (
    <div className="vfc-outils" data-fc-outils="">
      <ChampRecherche valeur={f.q} onChange={(q) => poser({ q })} placeholder={tr('fc.chercher')} micro={false} attrs={{ 'data-fc-chercher': '' }}/>
      <div className="vfc-outils-rang">
        <Segmente libelle={tr('fc.vueAfficher')} valeur={vue} onChange={(v) => { setVue(v); setMontre(PAGE); }}
          options={[{ cle: 'personnes', libelle: tr('fc.vue.personnes'), attrs: { 'data-fc-vue': 'personnes' } }, { cle: 'articles', libelle: tr('fc.vue.articles'), attrs: { 'data-fc-vue': 'articles' } }]}/>
        {!ordinateur ? <button type="button" className="sb-touche vfc-filtrer" data-fc-ouvrir-filtres="" aria-expanded={filtresOuverts} onClick={() => setFiltresOuverts(true)}><Icon name="filter" size={18}/><span>{tr('fc.filtres')}</span></button> : null}
      </div>
      {/* (18 déc., chasse-defauts) Favoris PAS LUS ou en lecture, liste vide : aucun « 0 favori · 0 à écrire » (« rien lu ne vaut
          pas rien », §5) — la phrase du vide dit déjà « Favoris pas lus ». */}
      {vue === 'personnes' && !((pasSu || lecture) && !visibles.length && !nChoisis) ? (
        <div className="vfc-compte-sel" role="status" aria-live="polite" data-fc-compte={`${nChoisis}/${cochablesVisibles}/${visibles.length}`}>
          <span className="vfc-compte-texte" data-fc-limite={nChoisis >= FC_MAX ? 'oui' : 'non'}>{nChoisis ? (nChoisis >= FC_MAX && !avis ? tr('fc.sel.plein', { n: FC_MAX }) : '') : tr('fc.l.resume', { n: visibles.length, k: cochablesVisibles })}</span>
          {cochablesVisibles || nChoisis ? <button type="button" className="sb-lien vfc-lien" data-fc-tout="" disabled={!!porte && !nChoisis} onClick={toutPrendre}>{nChoisis ? tr('fc.sel.aucun') : tr('fc.sel.tout')}</button> : null}
        </div>
      ) : null}
      {avis ? <p className="vfc-avis" data-fc-avis="">{avis}</p> : null}
    </div>
  );
  const listeNoeud = (
    <div className="vfc-liste" data-fc-liste={vue}>
      {lecture && !liste.length ? <Groupe attrs={{ 'aria-hidden': 'true', 'data-fc-squelette': '' }}>{[0, 1, 2, 3].map((i) => <Rangee key={i} vignette={<Vignette taille={44}/>} titre={'\u00a0'} sousTitre={'\u00a0'}/>)}</Groupe> : null}
      {pasSu && !liste.length ? <Vide phrase={tr('fc.pasSu')} detail={tr('fc.pasSuDetail')}/> : null}
      {vide && !pasSu ? <Vide phrase={personnes.length ? tr('fc.videFiltre') : tr('fc.vide')} detail={personnes.length ? '' : tr('fc.videDetail')}
        action={personnes.length ? null : <Bouton variante="teinte" onClick={() => allerOnglet('annonces')} attrs={{ 'data-vide-geste': 'annonces' }}>{tr('gpf.vide.annonces')}</Bouton>}/> : null}
      {liste.length ? <Groupe attrs={{ 'data-fc-groupe': vue }}>{liste.slice(0, montre).map(vue === 'personnes' ? ligneP : ligneA)}</Groupe> : null}
      {liste.length > montre ? <div className="vfc-plus"><button type="button" className="sb-touche" data-fc-plus="" onClick={() => setMontre((m) => m + PAGE)}>{tr('fc.plus', { n: liste.length - montre })}</button></div> : null}
      {vue === 'personnes' && lignesSites.length ? (
        <Groupe titre={tr('fc.autresSites')} attrs={{ 'data-fc-autres': '' }}>
          {lignesSites.map((s) => { const v = parSite[s]; const lu = autresLus === undefined ? undefined : autresLus === null ? null : autresLus[s];
            return <Rangee key={s} icone={<LogoSite site={s} taille={20}/>} titre={NOM_SITE[s]}
            const zero = !v && lu && chiffresLus[s] > 0;
            return <Rangee key={s} icone={<LogoSite site={s} taille={20}/>} titre={NOM_SITE[s]}
              sousTitre={lu === undefined ? tr('fc.site.lecture') : lu === false || lu === null ? tr('fc.site.pasLu') : !v && !zero ? tr('fc.site.sansChiffre') : s === 'vestiaire' ? tr('fc.qui.court.navigateur') : tr('fc.qui.court.pasFourni')}
              valeur={v ? tr('fc.l.favoris', { n: v.favoris }) : zero ? '0' : '—'} detailValeur={v ? tr('fc.l.annonces', { n: v.articles }) : ''} fin={v ? 'chevron' : null}
              onClick={v ? () => { setVue('articles'); poser({ site: s, article: '' }); } : null} attrs={{ 'data-fc-autre-site': s, 'data-fc-autre-n': v ? String(v.favoris) : (zero ? '0' : 'passu') }}/>; })}
        </Groupe>
      ) : null}
    </div>
  );
  const filtresNoeud = <Filtres f={f} poser={poser} comptesNoeud={comptesNoeud} compte={compte} articles={tousArticles.filter((a) => a.site === 'vinted')} Icon={Icon}/>;
  const barreSel = nChoisis ? (
    <div className="vfc-barre-sel" data-fc-barre-sel={String(nChoisis)}>
      {/* (29 déc., revue favoris) le nombre choisi : dans « Écrire à N », une fois ; la limite (« 15 au plus ») : une fois, en haut,
          seulement quand elle est atteinte — jamais en permanence (elle se lisait comme un refus avec 1 choix). */}
      <Bouton variante="plein" ajuste icone={<Icon name="send" size={18}/>} indisponible={!!porte} raison={porte ? tr('fp.raison.' + porte) : ''} onClick={onEcrire} attrs={{ 'data-fc-ecrire': String(nChoisis), 'data-fp-geste': 'envoyer', 'data-fp-permis': porte ? 'non' : 'oui' }}>
        {tr('fc.ecrireN', { n: nChoisis })}
      </Bouton>
    </div>
  ) : null;

  if (ordinateur) {
    return (
      <div className="vfc vfc-ordi" data-fc-centre="ordi" data-fc-vue={vue}>
        <aside className="vfc-volet vfc-volet-filtres" aria-label={tr('fc.filtres')}>{filtresNoeud}</aside>
        <section className="vfc-volet vfc-volet-liste" aria-label={tr('fc.liste')}>{haut}{barreOutils}{listeNoeud}</section>
        <aside className="vfc-volet vfc-volet-detail" aria-label={tr('fc.detail')} data-fc-volet-detail={ouvert ? 'plein' : 'vide'}>
          {barreSel}
          {detail || <div className="vfc-detail-vide"><Icon name="heart" size={22}/><p>{tr('fc.detailVide')}</p></div>}
        </aside>
      </div>
    );
  }
  return (
    <div className="vfc vfc-tel" data-fc-centre="tel" data-fc-vue={vue}>
      {haut}
      {barreOutils}
      {listeNoeud}
      {barreSel ? <div className="vfc-barre-place" aria-hidden="true"/> : null}
      {barreSel}
      <Feuille ouverte={filtresOuverts} onFermer={() => setFiltresOuverts(false)} titre={tr('fc.filtres')} detente="pleine" terminer={tr('fc.ok')} attrs={{ 'data-fc-feuille-filtres': '' }}>{filtresNoeud}</Feuille>
      <Feuille ouverte={!!detail} onFermer={() => setOuvert('')} titre={ouvertP ? (ouvertP.pseudo ? '@' + ouvertP.pseudo : tr('fc.detail')) : ouvertA ? NOM_SITE[ouvertA.site] : ''} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-fc-feuille-detail': '' }}>
        {detail}
      </Feuille>
    </div>
  );
}
