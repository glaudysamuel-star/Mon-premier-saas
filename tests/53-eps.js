// Fiche de leçon APC d'EPS (29/12/2026) : étapes d'une fiche d'EPS envoyée par un enseignant (prise en main, exploitation de la
// situation, mise en train, mise en place, pratique dirigée, objectivation, retour au calme) données à l'IA ; pas aux autres matières.
const { suite } = require("./outils");
const { ok, section, fin } = suite("53-eps");

(async () => {
  const { message, lireDemande } = await import("../src/ia.js");
  section("Consigne envoyée à l'IA");
  const eps = lireDemande({ niveau: "CE2", discipline: "eps", modele: "apc", lecon: "L'apprenant pratique la course de vitesse", seance: "Séance 1", duree: "45 min" }).demande;
  const m = message(eps);
  ok(["Prise en main", "Exploitation de la situation", "Mise en train", "Mise en place", "Pratique dirigée", "Objectivation", "Retour au calme"].every((x) => m.includes(x)), "EPS : les sept étapes de la fiche d'EPS");
  ok(/Exemple de situation/.test(m), "EPS : « Exemple de situation »");
  const sc = message(lireDemande({ niveau: "CE2", discipline: "sciences", modele: "apc", lecon: "Le corps humain" }).demande);
  ok(!/Mise en train|Retour au calme/.test(sc), "sciences : pas les étapes de l'EPS");
  const app = require("fs").readFileSync(__dirname + "/../public/app/lecons.js", "utf8");
  ok(/LC_PHASES_EPS = \["Présentation – Prise en main"/.test(app) && /disc === "eps" \? "Exemple de situation"/.test(app), "application : étapes et intitulé de l'EPS sur la fiche");
  fin();
})();
