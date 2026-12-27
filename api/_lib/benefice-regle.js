// ── LE BÉNÉFICE BRUT, CÔTÉ SERVEUR — UN MIROIR, PAS UNE COPIE (8 nov.) ────────
// Le bilan du mois par e-mail (api/_lib/bilan-mois.js) cumule la publication de
// l'écran Ventes (`vrm_benefice_jours`) avec la règle de l'APP (§11).
// ⚠️ NE RIEN MODIFIER ICI À LA MAIN : modifier App.jsx, puis refabriquer ce
//    fichier avec `node scripts/audit-bilan-mois.cjs --recopie` — l'audit exige
//    que chaque déclaration soit celle d'App.jsx au jeton près, puis les exécute.
/* eslint-disable */
export const jourClef = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export const BENEF_CHAMPS = ['n', 'ca', 'frais', 'nCout', 'cout', 'caCouvert', 'fraisCouverts', 'fraisInconnus', 'nL', 'nCoutL', 'nE', 'nCoutE', 'nVc', 'nCoutVc', 'nAi', 'nCoutAi',
  'caL', 'caCouvL', 'coutL', 'fraisCouvL', 'fiL', 'caE', 'caCouvE', 'coutE', 'fraisCouvE', 'fiE', 'caVc', 'caCouvVc', 'coutVc', 'fraisCouvVc', 'fiVc', 'caAi', 'caCouvAi', 'coutAi', 'fraisCouvAi', 'fiAi'];

export const beneficeVide = () => Object.fromEntries(BENEF_CHAMPS.map((k) => [k, 0]));

export const cumulerBenefice = (acc, b) => {
  if (!b) return acc;
  BENEF_CHAMPS.forEach((k, i) => { acc[k] = (acc[k] || 0) + (Number(Array.isArray(b) ? b[i] : b[k]) || 0); });
  if (Array.isArray(b) && b.length < BENEF_CHAMPS.length && [8, 10, 12, 14].some((i) => Number(b[i]) > 0)) acc.parInconnu = (acc.parInconnu || 0) + 1;
  return acc;
};

export const resumeBenefice = (acc) => {
  const brut = acc.caCouvert - acc.cout, fi = acc.fraisInconnus || 0;
  const net = fi > 0 ? null : (brut - acc.fraisCouverts) / 100;
  const nL = acc.nL || 0, nE = acc.nE || 0, nCoutL = acc.nCoutL || 0, nCoutE = acc.nCoutE || 0;
  const nVc = acc.nVc || 0, nCoutVc = acc.nCoutVc || 0, nAi = acc.nAi || 0, nCoutAi = acc.nCoutAi || 0;
  return { n: acc.n, nCout: acc.nCout, ca: acc.ca / 100, frais: acc.frais / 100, cout: acc.cout / 100,
    caCouvert: acc.caCouvert / 100, fraisCouverts: acc.fraisCouverts / 100, brut: brut / 100, net, fraisInconnus: fi,
    par: { Vinted: { n: acc.n - nL - nE - nVc - nAi, nCout: acc.nCout - nCoutL - nCoutE - nCoutVc - nCoutAi }, Leboncoin: { n: nL, nCout: nCoutL }, eBay: { n: nE, nCout: nCoutE }, Vestiaire: { n: nVc, nCout: nCoutVc }, Ailleurs: { n: nAi, nCout: nCoutAi } },
    // (10 déc.) Les euros de chaque site (centimes → euros) ; `parEur` faux ⇔ un jour publié avant n'a pas les siens.
    parEur: !((acc.parInconnu || 0) > 0), parEuros: (() => {
      const de = (s) => ({ ca: acc['ca' + s] || 0, caCouvert: acc['caCouv' + s] || 0, cout: acc['cout' + s] || 0, fraisCouverts: acc['fraisCouv' + s] || 0, fraisInconnus: acc['fi' + s] || 0 });
      const o = { Leboncoin: de('L'), eBay: de('E'), Vestiaire: de('Vc'), Ailleurs: de('Ai') };
      const moins = (k, tot) => tot - ['Leboncoin', 'eBay', 'Vestiaire', 'Ailleurs'].reduce((t, p) => t + o[p][k], 0);
      o.Vinted = { ca: moins('ca', acc.ca), caCouvert: moins('caCouvert', acc.caCouvert), cout: moins('cout', acc.cout), fraisCouverts: moins('fraisCouverts', acc.fraisCouverts), fraisInconnus: moins('fraisInconnus', fi) };
      for (const p of Object.keys(o)) for (const k of ['ca', 'caCouvert', 'cout', 'fraisCouverts']) o[p][k] = o[p][k] / 100;
      return o;
    })() };
};

export const beneficeDesJours = (jours, de, a, enPlus = null) => {
  const acc = beneficeVide();
  if (enPlus) cumulerBenefice(acc, enPlus);
  const k0 = jourClef(de), k1 = jourClef(a);
  for (const [k, b] of Object.entries(jours || {})) if (k >= k0 && k < k1) cumulerBenefice(acc, b);
  return resumeBenefice(acc);
};
