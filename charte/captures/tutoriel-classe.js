// Classe de démonstration fictive : CE1 B, 45 élèves, notes d'une évaluation (2 absents)
const NOMS = [["AHOUA Jean","G"],["AKA Brigitte","F"],["ASSI Rodrigue","G"],["BAMBA Issa","G"],["BEUGRÉ Sandrine","F"],["BROU Emmanuel","G"],["COULIBALY Aminata","F"],["DIABATÉ Moussa","G"],["DIARRA Fanta","F"],["DJÉ Patricia","F"],["DOUMBIA Seydou","G"],["ESSIS Laetitia","F"],["FOFANA Karim","G"],["GBAGBI Rachel","F"],["GNAGNE Hervé","G"],["KACOU Estelle","F"],["KANGA Didier","G"],["KOFFI Ange","G"],["KONAN Paul","G"],["KONÉ Salimata","F"],["KOUAMÉ Christelle","F"],["KOUASSI Grâce","F"],["KOUAKOU Serge","G"],["LOBOGNON Eric","G"],["MÉITÉ Awa","F"],["N'DRI Prisca","F"],["N'GORAN Arsène","G"],["N'GUESSAN Yves","G"],["OUATTARA Mariam","F"],["SANOGO Abdoul","G"],["SÉRY Nadège","F"],["SORO Ibrahim","G"],["TANOH Esther","F"],["TIÉ Bernard","G"],["TOURÉ Kadidia","F"],["TRAORÉ Awa","F"],["YAPI Noël","G"],["YAO Koffi","G"],["YÉO Djénéba","F"],["ZADI Josiane","F"],["ZORO Junior","G"],["KONÉ Lassina","G"],["AMANI Rose","F"],["BLÉ Marius","G"],["GOHOU Ruth","F"]];
NOMS.sort((a, b) => a[0].localeCompare(b[0], "fr"));
const ABSENTS = [5, 30]; // le premier est dans la partie filmée à vitesse réelle
let g = 7; const alea = () => (g = (g * 16807) % 2147483647) / 2147483647;
const MAX = { exp_texte: 30, eveil_milieu: 30, dictee: 20, maths: 30 };
const NOTES = { exp_texte: [], eveil_milieu: [], dictee: [], maths: [] };
NOMS.forEach((_, i) => {
  const niveau = 0.25 + 0.7 * alea();
  for (const [m, max] of Object.entries(MAX)) {
    if (ABSENTS.includes(i)) { NOTES[m].push(""); continue; }
    let n = Math.max(0, Math.min(max, Math.round((niveau + (alea() - 0.5) * 0.25) * max * 2) / 2));
    NOTES[m].push(String(n).replace(".", ","));
  }
});
module.exports = { NOMS, NOTES, ABSENTS };
