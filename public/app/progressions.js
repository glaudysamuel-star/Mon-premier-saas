// Fichéo — Progressions officielles (DPFC, programmes éducatifs et guides d’exécution du primaire).
// Transcrites des tableaux de progression de chaque discipline, semaine par semaine (32 semaines).
// Format : une ligne par semaine ou groupe de semaines : « 5: texte » ou « 3-4: texte ». Vide = rien d’indiqué par le guide.
// « @CM2 » : même progression que le CM2 (le guide la donne identique).
// EDHC : une leçon par quinzaine (semaines paires du guide). AEC du CE1 au CM2 : une séance par quinzaine (séance k en semaine 2k-1).
// Le guide du CE1 ne donne pas de progression d’EPS : la ligne reste vide, à remplir par l’enseignant.
const PROGRESSIONS = {
  CP1: {
    poesie: `1: L’école : poème 1
2: L’école : poème 1 (suite)
3: L’école : poème 2
4: L’école : poème 2 (suite)
5-6: Évaluation
7: La famille : poème 1
8: La famille : poème 1 (suite)
9: La famille : poème 2
10: La famille : poème 2 (suite)
11: Évaluation
12: La maison : poème 1
13: La maison : poème 1 (suite)
14: La maison : poème 2
15: La maison : poème 2 (suite)
16: Évaluation
17: L’hygiène : poème 1
18: L’hygiène : poème 1 (suite)
19: L’hygiène : poème 2
20: L’hygiène : poème 2 (suite)
21: Évaluation
22: Les jeux : poème 1
23: Les jeux : poème 1 (suite)
24: Les jeux : poème 2
25: Les jeux : poème 2 (suite)
26: Évaluation
27: La vie communautaire : poème 1
28: La vie communautaire : poème 1 (suite)
29: La vie communautaire : poème 2
30: La vie communautaire : poème 2 (suite)
31: Évaluation`,
    lecture: `1: Préapprentissage : les points, les traits verticaux et horizontaux
2: Préapprentissage : le quadrillage, les lignes obliques
3: Préapprentissage : les lignes brisées, les vagues
4: Préapprentissage : les spirales, les ronds
5: Préapprentissage : les courbes, les ponts
6: Préapprentissage : les boucles, les cannes
7: Les voyelles orales : a, o
8: Les voyelles orales : i, u
9: Évaluation
10: Les consonnes orales : l, s
11: Les consonnes orales : r, t
12: Évaluation
13: Les voyelles orales : e, é
14: Les consonnes orales : d, p
15-16: Évaluation
17: Les consonnes nasales : n, m
18: Les voyelles orales : ai / ei, è / ê
19-20: Évaluation
21: Les consonnes orales : v, b
22: Les voyelles orales : ou, au / eau
23-24: Évaluation
25: Les voyelles nasales : on, an / en
26: Les consonnes orales : c, f
27-28: Évaluation
29: Les consonnes orales : j, g / gu
30: Les graphèmes particuliers : h, ch
31: Évaluation
32: Évaluation de niveau`,
    eo: `1: La présentation
2: Le départ à l’école
3: Évaluation
4: Les salutations
5: La présentation de la famille
6: Évaluation
7: À la boutique
8: Au marché
9: Évaluation
10: Le repas en famille
11: L’intérieur de la maison
12: Évaluation
13: Les travaux ménagers
14: Au jardin
15: Évaluation
16: L’hygiène corporelle
17: L’hygiène vestimentaire
18: Évaluation
19: À la fête
20: Les jeux avec les amis
21: Évaluation
22: À l’hôpital
23: L’eau de boisson
24: Évaluation
25: Une visite chez des amis
26: La vie avec les autres
27: Évaluation
28: Une visite au zoo
29: En voyage
30: Évaluation
31: Évaluation de niveau`,
    ee: `1: Préapprentissage : les points, les traits verticaux et horizontaux
2: Préapprentissage : le quadrillage, les lignes obliques
3: Préapprentissage : les lignes brisées, les vagues
4: Préapprentissage : les spirales, les ronds
5: Préapprentissage : les courbes, les ponts
6: Préapprentissage : les boucles, les cannes
7: Complètement de mots avec une lettre-son : a, o
8: Complètement de mots avec une lettre-son : i, u
9: Évaluation
10: Complètement de mots avec une syllabe : l, s
11: Complètement de mots avec une syllabe : r, t
12: Évaluation
13: Complètement d’une phrase avec un ou des mots : e, é
14: Reconstitution de mots à partir de syllabes : d, p
15-16: Évaluation
17: Reconstitution de phrase à partir de mots : n, m
18: Production de mots à partir d’une lettre-son : ai / ei, è / ê
19-20: Évaluation
21: Production de mots à partir d’une syllabe : v, b
22: Production de phrase à partir d’un mot : ou, au / eau
23-24: Évaluation
25: Production de mots à partir d’un dessin : on, an / en
26: Production de phrase à partir d’un dessin : c, f
27-28: Évaluation
29: Décomposition de phrase en segments : j, g / gu
30: Décomposition de phrase en mots : h, ch
31: Évaluation
32: Évaluation de niveau`,
    edhc: `1: Les symboles de la Côte d’Ivoire : le drapeau
2: Les symboles de la Côte d’Ivoire : l’hymne national
3: Évaluation / Remédiation
4: Les principes démocratiques : le règlement intérieur de la classe
5: Les principes démocratiques : les délégués de la classe
6: Évaluation / Remédiation
7: Les droits de l’enfant : le droit à un nom et à un prénom
8: Les droits de l’enfant : le droit à la protection
9: Évaluation / Remédiation
10: Le droit à la différence : l’acceptation de l’autre avec ses différences
11: Le droit à la différence : la paix
12: Évaluation / Remédiation
13: Les bons comportements à la maison
14: Les bons comportements à l’école
15: Les biens publics
16: Évaluation / Remédiation
17: La traversée de la route
18: La traversée aux feux tricolores
19: Évaluation / Remédiation
20: L’hygiène corporelle
21: L’hygiène vestimentaire
22: Les objets pointus et les objets tranchants
23: L’intoxication médicamenteuse
24: Évaluation / Remédiation
25: L’entretien du cadre de vie
26: L’utilisation des poubelles
27: Évaluation / Remédiation`,
    aec: `1: Exploration du milieu : collection des matériaux du milieu
2: Exploration du milieu : préparation de l’argile ou terre argileuse
3: Exploration du milieu : préparation des colorants, fabrication de pinceaux
4: Animation de surface par collage
5: Discrimination des bruits et sons
6: Évaluation de l’expression plastique
7: Animation de surface : la répétition
8: Chants et communication : chant en français
9: Chants et communication : chant en langues nationales
10: Évaluation de l’expression musicale
11: Imitation de mouvements
12: Peinture et décoration d’une surface
13: Évaluation de l’expression plastique
14: Production de sons variés
15: Production de rythmes
16: Évaluation de l’expression corporelle
17: Technique du modelage
18: Appréciation des productions plastiques
19: Évaluation de l’expression plastique
20: Renforcement de l’expression plastique
21: Évaluation de la compétence 1 (expression plastique)
22: Jeux chantés et dansés
23: Appréciation des productions musicales
24: Évaluation de l’expression musicale
25: Renforcement de l’expression musicale
26: Évaluation de la compétence 2 (expression musicale)
27: Jeux corporels
28: Appréciation des gestes et des mouvements
29: Appréciation des maquillages et des déguisements
30: Évaluation de l’expression corporelle
31: Renforcement de l’expression corporelle`,
    maths: `1-2: Le repérage dans un milieu
3: Séances de régulation
4: Les lignes
5: Séances de régulation
6: Le tri et le classement
7: Séances de régulation
8: Le rangement
9: Séances de régulation
10-11: La correspondance
12: Séances de régulation
13-18: Les nombres de 0 à 20
19: Séances de régulation
20-21: Le rangement des nombres de 0 à 20
22: Séances de régulation
23-28: L’addition
29-30: Séances de régulation
31-32: Révision`,
    eps: `1-3: Les 3 actions du maître
4: Les séances-objets : actions générales
5: Les jeux de locomotion : le saut des rivières 1
6: Les séances-objets : actions générales
7: Les jeux de locomotion : le saut des rivières 2
8: Les séances-objets : actions générales
9: Les jeux de locomotion : le saut des rivières 3
10-11: Séances à l’initiative du maître
12: Les jeux de locomotion : le témoin 1
13: Gymnastique : les combinaisons 1
14: Les jeux de locomotion : le témoin 2
15: Gymnastique : les combinaisons 2
16: Les jeux de locomotion : le témoin 3
17: Gymnastique : les combinaisons 3
18-19: Séances à l’initiative du maître
20: Les séances-objets : différentes manières
21: Gymnastique : les combinaisons 4
22: Les séances-objets : différentes manières
23: Gymnastique : les combinaisons 5
24: Les séances-objets : différentes manières
25: Gymnastique : les combinaisons 6
26-27: Séances à l’initiative du maître
28: Gymnastique : les combinaisons 7
29-30: Les jeux de locomotion
31-32: Organisation de jeux`,
  },
  CP2: {
    poesie: `1: L’école : poème 1
2: L’école : poème 1 (suite)
3: L’école : poème 2
4: L’école : poème 2 (suite)
5-6: Évaluation
7: La famille : poème 1
8: La famille : poème 1 (suite)
9: La famille : poème 2
10: La famille : poème 2 (suite)
11: Évaluation
12: Le village : poème 1
13: Le village : poème 1 (suite)
14: Le village : poème 2
15: Le village : poème 2 (suite)
16: Évaluation
17: L’eau : poème 1
18: L’eau : poème 1 (suite)
19: L’eau : poème 2
20: L’eau : poème 2 (suite)
21: Évaluation
22: Les jeux : poème 1
23: Les jeux : poème 1 (suite)
24: Les jeux : poème 2
25: Les jeux : poème 2 (suite)
26: Évaluation
27: La vie communautaire : poème 1
28: La vie communautaire : poème 1 (suite)
29: La vie communautaire : poème 2
30: La vie communautaire : poème 2 (suite)
31-32: Évaluation`,
    lecture: `1: Les groupes liquides : pr, tr
2: Les groupes liquides : vr, br
3: Activités d’évaluation
4: Les groupes liquides : cr, fr
5: Les groupes liquides : dr, gr
6: Activités d’évaluation
7: Les groupes liquides : gl, cl
8: Les groupes liquides : pl, fl / bl
9: Activités d’évaluation
10: Les digrammes : in / ain / ein, oeu / eu
11: Les digrammes : er / ez, om / am
12: Activités d’évaluation
13: Les consonnes à graphie multiple : k / qu, ge / gi
14: Les consonnes à graphie multiple : s / z, c / ç
15: Activités d’évaluation
16: Les voyelles composées : oin, ion / tion
17: Les voyelles composées : ian, ien
18: Activités d’évaluation
19: Les graphies du son [ɛ] : er, erre
20: Les graphies du son [ɛ] : elle, ette
21: Activités d’évaluation
22: Les associations avec semi-voyelle : ille, euille / ouille
23: Les associations avec semi-voyelle : eille, ail
24: Activités d’évaluation
25: Les digrammes : gn, ph
26: Les graphèmes particuliers : y, x
27: Activités d’évaluation
28: Lecture d’un conte
29: Lecture d’une bande dessinée
30-31: Activités d’évaluation
32: Activités d’évaluation de niveau`,
    eo: `1: Le retour de l’école
2: De nouveaux livres
3: Activités d’évaluation
4: Les travaux domestiques
5: Une vie paisible avec les autres
6: Activités d’évaluation
7: Chez le menuisier
8: Chez le mécanicien de vélo
9: Activités d’évaluation
10: Un incendie
11: L’orage
12: Activités d’évaluation
13: Au champ
14: À la pêche
15: Activités d’évaluation
16: À l’usine
17: À la poste
18: Activités d’évaluation
19: Le vaccin
20: L’utilisation de l’eau
21: Activités d’évaluation
22: Un match de football
23: Un récit de vacances
24: Activités d’évaluation
25: À l’aéroport
26: Au port
27: Activités d’évaluation
28: La fabrication de jouets
29: Le dessin
30-31: Activités d’évaluation
32: Activités d’évaluation de niveau`,
    ee: `1: Complètement de mots avec des syllabes : pr, tr
2: Complètement de mots avec des syllabes : vr, br
3: Activités d’évaluation
4: Complètement de phrases avec des mots : cr, fr
5: Complètement de phrases avec des mots : dr, gr
6: Activités d’évaluation
7: Reconstitution de mot à partir de syllabes : gl, cl
8: Reconstitution de mot à partir de syllabes : pl, fl / bl
9: Activités d’évaluation
10: Complètement de mots avec des lettres-sons : in / ain / ein, oeu / eu
11: Complètement de mots avec des lettres-sons : er / ez, om / am
12: Activités d’évaluation
13: Reconstitution d’une phrase : k / qu, ge / gi
14: Reconstitution d’une phrase : s / z, c / ç
15: Activités d’évaluation
16: Production de mots à partir de syllabes : oin, ion / tion
17: Production de mots à partir de syllabes : ian, ien
18: Activités d’évaluation
19: Production de phrases à partir de mots : er, erre
20: Production de phrases à partir de mots : elle, ette
21: Activités d’évaluation
22: Production de mots ou de phrases à partir de dessins : ille, euille / ouille
23: Production de mots ou de phrases à partir de dessins : eille, ail
24: Activités d’évaluation
25: Décomposition d’une phrase en segments : gn, ph
26: Décomposition d’une phrase en mots : y, x
27-30: Activités d’évaluation
31-32: Activités d’évaluation de niveau`,
    edhc: `1: Les symboles de la Côte d’Ivoire : le drapeau national
2: Les symboles de la Côte d’Ivoire : l’hymne national
3: Activité d’évaluation / Régulation
4: Les principes démocratiques : le règlement intérieur de l’école
5: Les principes démocratiques : le gouvernement de la classe
6: Les principes démocratiques : les décisions du groupe
7: Activité d’évaluation / Régulation
8: Les droits de l’enfant : le droit à un nom et à un prénom
9: Les droits de l’enfant : le droit à la parole
10: Les droits de l’enfant : le droit à la protection
11: Activité d’évaluation / Régulation
12: Le droit à la différence : l’acceptation de l’autre avec ses différences
13: Le droit à la différence : la paix
14: Activité d’évaluation / Régulation
15: Les bons comportements à la maison
16: Les biens publics
18: Activité d’évaluation / Régulation
19: La traversée de la route
20: La traversée aux feux tricolores
21: Activité d’évaluation / Régulation
22: L’hygiène corporelle et bucco-dentaire
23: La chute
24: Les objets pointus et les objets tranchants
25: L’intoxication
26: Activité d’évaluation / Régulation
27: L’utilisation des poubelles
28: La bonne utilisation de l’électricité et de l’eau
29: Activité d’évaluation / Régulation`,
    aec: `1: Exploration du milieu : collection des matériaux du milieu
2: Exploration du milieu : préparation de l’argile ou terre argileuse
3: Exploration du milieu : préparation des colorants, fabrication de pinceaux
4: Animation de surface par collage
5: Discrimination des bruits et sons
6: Évaluation de l’expression plastique
7: Animation de surface : motifs alternés
8: Imitation de mouvements : le déplacement des animaux
9: Évaluation de l’expression plastique
10: Production de sons et de bruits
11: Peinture et décoration d’une surface : la bruine
12: Évaluation de l’expression musicale
13: Codage et décodage des sons
14: Déplacements et communication : imitation d’un animal agressif
15: Appréciation des gestes et des mouvements
16: Appréciation des maquillages et des déguisements
17: Évaluation de l’expression corporelle
18: Renforcement de l’expression corporelle
19: Évaluation de la compétence 3 (expression corporelle)
20: Technique de modelage : empreintes sur une plaque d’argile
21: Technique de modelage : réaliser des formes
22: Appréciation des productions plastiques
23: Évaluation de l’expression plastique
24: Renforcement de l’expression plastique
25: Évaluation de la compétence 1 (expression plastique)
26: Chants et communication : chant en français
27: Chants et communication : chant en langues nationales
28: Jeux chantés et dansés
29: Appréciation des productions musicales
30: Évaluation de l’expression musicale
31: Renforcement de l’expression musicale`,
    maths: `1-2: Les nombres de 0 à 20
3: Séances de régulation
4-6: Les nombres de 21 à 100
7: Séances de régulation
8-9: Les signes <, > et =
10: Séances de régulation
11-13: L’addition
14: Séances de régulation
15-17: La multiplication
18: Séances de régulation
19: La soustraction
20: Séances de régulation
21: Les solides
22: Séances de régulation
23: La prise d’empreintes des faces planes des solides
24: Séances de régulation
25: Le tracé d’empreintes des faces planes des solides
26: Séances de régulation
27: La longueur
28: Séances de régulation
29: La capacité
30: Séances de régulation
31-32: Révision`,
    eps: `1-3: Les 3 actions du maître
4: Les séances-objets : actions générales
5: Les jeux de locomotion : le saut des rivières 1
6: Les séances-objets : actions générales
7: Les jeux de locomotion : le saut des rivières 2
8: Les séances-objets : actions générales
9: Les jeux de locomotion : le saut des rivières 3
10-11: Séances à l’initiative du maître
12: Les jeux de locomotion : le témoin 1
13: Gymnastique : les combinaisons 1
14: Les jeux de locomotion : le témoin 2
15: Gymnastique : les combinaisons 2
16: Les jeux de locomotion : le témoin 3
17: Gymnastique : les combinaisons 3
18-19: Séances à l’initiative du maître
20: Les séances-objets : différentes manières
21: Gymnastique : les combinaisons 4
22: Les séances-objets : différentes manières
23: Gymnastique : les combinaisons 5
24: Les séances-objets : différentes manières
25: Gymnastique : les combinaisons 6
26-27: Séances à l’initiative du maître
29: Gymnastique : les combinaisons 7
31-32: Organisation de jeux`,
  },
  CE1: {
    poesie: `1: La famille, l’école : poème 1
2: La famille, l’école : poème 1 (suite)
3: La famille, l’école : poème 2
4: La famille, l’école : poème 2 (suite)
5-6: Évaluation
7: Les faits de société : poème 1
8: Les faits de société : poème 1 (suite)
9: Les faits de société : poème 2
10: Les faits de société : poème 2 (suite)
11-12: Évaluation
13: L’eau et la santé : poème 1
14: L’eau et la santé : poème 1 (suite)
15: L’eau et la santé : poème 2
16: L’eau et la santé : poème 2 (suite)
17-18: Évaluation
19: La paix et la tolérance : poème 1
20: La paix et la tolérance : poème 1 (suite)
21: La paix et la tolérance : poème 2
22: La paix et la tolérance : poème 2 (suite)
23-24: Évaluation
25: Le sport et les loisirs : poème 1
26: Le sport et les loisirs : poème 1 (suite)
27: Le sport et les loisirs : poème 2
28: Le sport et les loisirs : poème 2 (suite)
29-30: Évaluation
31-32: Évaluation de niveau`,
    lecture: `1: 2 textes en liaison avec « la famille »
2: 2 textes en liaison avec « l’école »
3: 2 textes en liaison avec « le village / la ville »
4: 2 textes en liaison avec « les habitations »
5-6: Activités d’évaluation
7: 2 textes en liaison avec « les fêtes »
8: 2 textes en liaison avec « les marchés / les boutiques »
9: 2 textes en liaison avec « le portrait »
10: 2 textes en liaison avec « l’habillement »
11-12: Activités d’évaluation
13: 2 textes en liaison avec « l’hygiène, la maladie »
14: 2 textes en liaison avec « l’eau, source de vie »
15: 2 textes en liaison avec « les travaux des champs et l’agriculture »
16: 2 textes en liaison avec « la protection des animaux »
17-18: Activités d’évaluation
19: 2 textes en liaison avec « la paix et la tolérance »
20: 2 textes en liaison avec « le citoyen et l’impôt »
21: 2 textes en liaison avec « les métiers »
22: 2 textes en liaison avec « l’état civil »
23-24: Activités d’évaluation
25: 2 textes en liaison avec « les sports »
26: 2 textes en liaison avec « les cérémonies d’ici et d’ailleurs »
27: 2 textes en liaison avec « les voyages et les moyens de transport »
28: 2 textes en liaison avec « les vacances »
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    eo: `1: La présentation de la famille
2: Le journal scolaire
3: La quête de renseignements
4: Le compte rendu de mission
5-6: Activités d’évaluation
7: La description d’un objet
8: La description de métiers
9: Le portrait
10: La description de l’école
11-12: Activités d’évaluation
13: L’expression des différents moments
14: Le déroulement d’actions simultanées
15: Les actions récentes
16: La description d’actions successives
17-18: Activités d’évaluation
19: La formulation de conseils
20: L’explication de l’impôt
21: L’explication des règles d’un jeu
22: Explication de l’importance de l’état civil
23-24: Activités d’évaluation
25: Le récit d’une histoire vécue
26: La suite d’une histoire
27: Les voyages et les moyens de transport
28: La formulation de projets de vacances
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    ee: `1: La présentation de la famille
2: Le journal scolaire
3: La recherche d’informations
4: Le compte rendu de missions
5-6: Activités d’évaluation
7: La description d’un objet
8: La description de métiers
9: Le portrait
10: La description de l’école
11-12: Activités d’évaluation
13: Les différents moments
14: Les actions simultanées
15: Les actions récentes
16: Les actions successives
17-18: Activités d’évaluation
19: La formulation de conseils
20: L’explication de l’impôt
21: L’explication des règles d’un jeu
22: L’explication de l’importance de l’état civil
23-24: Activités d’évaluation
25: Le récit d’une histoire vécue
26: La suite d’une histoire
27: Le récit d’un voyage
28: Les projets de vacances
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    et1: `1: Les mots relatifs à la famille / L’alphabet
2: Les mots relatifs à l’école / Le découpage des mots en syllabes
3: Les mots relatifs au village et à la ville / Le dictionnaire
4: Les mots relatifs aux habitations / La lettre finale d’un nom, d’un adjectif qualificatif
5-6: Activités d’évaluation
7: Les mots relatifs aux fêtes / « an / en »
8: Les mots relatifs aux marchés et aux boutiques / Le son [s]
9: Les mots relatifs au portrait / « sion, ssion, tion »
10: Les mots relatifs à l’habillement / « m » devant m, b, p
11-12: Activités d’évaluation
13: Les mots relatifs à l’hygiène et à la maladie / « é, è, ê »
14: Les mots relatifs à l’eau, source de vie / « c » devant « a, o, u »
15: Les mots relatifs à l’agriculture / « ç » devant « a, o, u »
16: Les mots relatifs à la protection des animaux / « g / gu »
17-18: Activités d’évaluation
19: Mots relatifs à la paix et à la tolérance / « on / ont »
20: Mots relatifs au citoyen et à l’impôt / « ou / où »
21: Mots relatifs aux métiers / « ail / aille, eil / eille, euil / euille »
22: Mots relatifs à l’état civil / Les noms terminés par « eur »
23-24: Activités d’évaluation
25: Les mots relatifs aux sports / Les noms féminins en « é »
26: Les mots relatifs aux cérémonies d’ici et d’ailleurs / Le féminin des noms et des adjectifs terminés par « n »
27: Les mots relatifs aux voyages et aux moyens de transport / Les noms féminins terminés par « ai »
28: Les mots relatifs aux vacances / Les noms féminins terminés par « i »
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    et2: `1: Le groupe nominal / Le verbe
2: Les déterminants / L’infinitif des verbes
3: Le nom propre, le nom commun / Les pronoms de conjugaison
4: L’adjectif qualificatif / Le passé, le présent et le futur
5-6: Activités d’évaluation
7: La phrase déclarative / Les verbes en « er » au présent de l’indicatif
8: La phrase interrogative / Les verbes en « ir » au présent de l’indicatif
9: La phrase affirmative / Le verbe « avoir » au présent de l’indicatif
10: La phrase négative / Le verbe « être » au présent de l’indicatif
11-12: Activités d’évaluation
13: La phrase simple / Le verbe « dire » au présent de l’indicatif
14: Les groupes obligatoires / Le verbe « aller » au présent de l’indicatif
15: Les constituants du groupe sujet / Le verbe « faire » au présent de l’indicatif
16: Les constituants du groupe verbal / Le verbe « venir » au présent de l’indicatif
17-18: Activités d’évaluation
19: Les pronoms / Les verbes en « er » au futur simple de l’indicatif
20: Les pronoms personnels sujets / Les verbes en « ir » au futur simple de l’indicatif
21: Les pronoms personnels compléments (1) / Le verbe « être » au futur simple de l’indicatif
22: Les pronoms personnels compléments (2) / Le verbe « avoir » au futur simple de l’indicatif
23-24: Activités d’évaluation
25: Le genre du nom / Les verbes en « er » au passé composé de l’indicatif
26: Le nombre du nom / Les verbes en « ir » au passé composé de l’indicatif
27: L’accord de l’adjectif qualificatif en genre / Le verbe « faire » au passé composé de l’indicatif
28: L’accord de l’adjectif qualificatif en nombre / Le verbe « aller » au passé composé de l’indicatif
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    sciences: `1-2: La découverte d’un milieu de vie
3: Évaluation / Remédiation
4: La vie des animaux
5: Évaluation / Remédiation
6-8: La vie des plantes
9: Évaluation / Remédiation
10: Les relations alimentaires entre les êtres vivants
11-12: Évaluation / Remédiation
13: Régulation
14: L’eau et ses usages
15: Évaluation / Remédiation
16: L’air et ses usages
17: Évaluation / Remédiation
18: L’alimentation
19: Évaluation / Remédiation
20: Les plantes médicinales
21-22: Évaluation / Remédiation
23: Régulation
24-25: La fabrication d’un filtre à eau
26: Évaluation / Remédiation
27: L’utilisation du filtre à eau
28-29: Évaluation / Remédiation`,
    hg: `1: Le jour
2: La semaine
3: Évaluation
4: Remédiation
5: Les repères naturels
6: Les repères conventionnels
7: Évaluation
8: Remédiation
9: La famille
10: L’histoire de mon village ou de ma commune
11: Évaluation
12: Remédiation
13: Les types de relief
14: Les rapports entre l’homme et le relief
15: Les éléments du climat
16: Les rapports entre l’homme et le climat
17: Évaluation
18: Remédiation
19: Les différents peuples lagunaires
20: Les caractéristiques des peuples lagunaires
21: Les différents peuples de la forêt
22: Les caractéristiques des peuples de la forêt
23: Les différents peuples de la savane
24: Les caractéristiques des peuples de la savane
25: Évaluation
26: Remédiation
27: Les types de végétation
28: Les rapports entre l’homme et la végétation
29: Les cours d’eau
30: Les eaux stagnantes
31: Évaluation
32: Remédiation`,
    edhc: `2: Les autorités coutumières de son pays
4: Les lois et règlements et les principes démocratiques
6: Évaluation
8: Le droit à la nationalité
10: Les droits à l’éducation et à la santé et le bien-être de l’enfant
12: Évaluation
14: La tolérance et la préservation de la cohésion de la communauté
16: Les panneaux de danger et d’obligation et la sécurité des usagers
18: Évaluation
20: Les règles de protection des aliments et la santé des individus
22: Les règles de gestion de l’eau et le bien-être des individus
24: Évaluation
26: Les métiers et le bien-être de l’individu
28: Évaluation`,
    aec: `1: Exploration du milieu : collection du matériel et des matériaux
3: Exploration du milieu : préparation de l’argile, du colorant, des pinceaux
5: Fabrication d’instruments simples de musique
7: Animation de surface par collage
9: Évaluation de l’expression plastique
11: Remédiation et renforcement
13: Utilisation d’instruments et production de sons
15: Technique de modelage
17: Découverte des notions de base en musique : les notes
19: Évaluation de l’expression musicale
21: Remédiation et renforcement
23: Technique de tressage : fabrication d’une natte
25: Chant et communication : chant en langue nationale
27: Évaluation de l’expression plastique
29: Remédiation et renforcement`,
    maths: `1-2: Les nombres de 0 à 1000
3-4: Séances de régulation
5-6: L’addition des nombres de 0 à 1000
7: Séances de régulation
8-9: La soustraction des nombres de 0 à 1000
10: Séances de régulation
11-12: La multiplication des nombres de 0 à 1000
13: Séances de régulation
14-15: La division des nombres de 0 à 1000
16: Séances de régulation
17: Le pavé droit et le cube
18: Séances de régulation
19: Les droites
20: Séances de régulation
21-22: Le rectangle et le carré
23: Séances de régulation
24: Les longueurs
25: Séances de régulation
26: Les durées
27: Séances de régulation
28: La monnaie
29-30: Séances de régulation
31-32: Révision`,
    eps: ``,
  },
  CE2: {
    poesie: `1: La famille et le travail : poème 1
2: La famille et le travail : poème 1 (suite)
3: La famille et le travail : poème 2
4: La famille et le travail : poème 2 (suite)
5-6: Évaluation
7: Le civisme et la paix sociale : poème 1
8: Le civisme et la paix sociale : poème 1 (suite)
9: Le civisme et la paix sociale : poème 2
10: Le civisme et la paix sociale : poème 2 (suite)
11-12: Évaluation
13: L’environnement et la santé : poème 1
14: L’environnement et la santé : poème 1 (suite)
15: L’environnement et la santé : poème 2
16: L’environnement et la santé : poème 2 (suite)
17-18: Évaluation
19: Les faits de société : poème 1
20: Les faits de société : poème 1 (suite)
21: Les faits de société : poème 2
22: Les faits de société : poème 2 (suite)
23-24: Évaluation
25: Le sport et les loisirs : poème 1
26: Le sport et les loisirs : poème 1 (suite)
27: Le sport et les loisirs : poème 2
28: Le sport et les loisirs : poème 2 (suite)
29-30: Évaluation
31-32: Évaluation de niveau`,
    lecture: `1: 2 textes en liaison avec « la vie familiale »
2: 2 textes en liaison avec « les coopératives »
3: 2 textes en liaison avec « la solidarité »
4: 2 textes en liaison avec « les métiers »
5-6: Activités d’évaluation
7: 2 textes en liaison avec « la paix et la tolérance »
8: 2 textes en liaison avec « la vie dans un milieu propre »
9: 2 textes en liaison avec « le citoyen et l’impôt »
10: 2 textes en liaison avec « le bon citoyen »
11-12: Activités d’évaluation
13: 2 textes en liaison avec « l’eau, source de vie »
14: 2 textes en liaison avec « hygiène et maladie »
15: 2 textes en liaison avec « savanes et forêts »
16: 2 textes en liaison avec « rivières, fleuves, lagunes et mers »
17-18: Activités d’évaluation
19: 2 textes en liaison avec « les vêtements »
20: 2 textes en liaison avec « les fêtes »
21: 2 textes en liaison avec « les lieux publics »
22: 2 textes en liaison avec « le travail des enfants »
23-24: Activités d’évaluation
25: 2 textes en liaison avec « voyages et moyens de transport »
26: 2 textes en liaison avec « les moyens modernes de communication »
27: 2 textes en liaison avec « le sport »
28: 2 textes en liaison avec « les vacances »
29: Activités d’évaluation
30-32: Évaluation de niveau`,
    eo: `1: La vie en famille
2: Des questions pour se renseigner
3: Des questions pour s’informer
4: Un message
5-6: Activités d’évaluation
7: Importance de la paix
8: Importance de la propreté
9: Importance de l’impôt
10: Les règles d’un jeu
11-12: Activités d’évaluation
13: Le « vous » de politesse
14: Les règles d’hygiène
15: Des conseils
16: Des recommandations
17-18: Activités d’évaluation
19: La description de tenues vestimentaires
20: Le déroulement d’une fête
21: La description d’un lieu
22: Le portrait d’un travailleur
23-24: Activités d’évaluation
25: Les actions successives
26: Les actions simultanées
27: Le début d’une histoire
28: La suite et la fin d’une histoire
29-30: Activités d’évaluation
31-32: Évaluation de niveau`,
    ee: `1: La vie en famille
2: Des questions pour se renseigner
3: Des questions pour s’informer
4: Un message
5-6: Évaluation
7: L’importance de la paix
8: L’importance de la propreté
9: L’importance de l’impôt
10: Les règles d’un jeu
11-12: Évaluation
13: Le « vous » de politesse
14: Les règles d’hygiène
15: Des conseils
16: Des recommandations
17-18: Évaluation
19: La description de tenues vestimentaires
20: Le déroulement d’une fête
21: La description d’un lieu
22: Le portrait d’un travailleur
23-24: Évaluation
25: Les actions successives
26: Les actions simultanées
27: Le début d’une histoire
28: La suite et la fin d’une histoire
29-30: Évaluation
31-32: Évaluation de niveau`,
    et1: `1: Mots relatifs à la vie familiale / Le dictionnaire
2: Mots relatifs aux coopératives / « l’ », « j’ »
3: Mots relatifs à la solidarité / m devant b, p et m
4: Mots relatifs aux métiers / « ç » devant a, o, u
5-6: Évaluation
7: Mots relatifs à la paix et à la tolérance / son, sont
8: Mots relatifs à la vie dans un milieu propre / ou, où
9: Mots relatifs au citoyen et à l’impôt / ces, ses
10: Mots relatifs au bon citoyen / « é » ou « er » à la fin d’un verbe
11-12: Évaluation
13: Mots relatifs à l’eau, source de vie / Le pluriel des noms en « al »
14: Mots relatifs à l’hygiène et à la maladie / Le pluriel des noms en « eau, au, eu »
15: Mots relatifs à la forêt et à la savane / Le pluriel des noms en « ou »
16: Mots relatifs aux rivières, fleuves, lagunes et mers / Le pluriel des noms terminés par « s, x, z »
17-18: Évaluation
19: Mots relatifs aux vêtements / Noms féminins terminés par « ai »
20: Mots relatifs aux fêtes / Noms féminins terminés par « i »
21: Mots relatifs aux lieux publics / La lettre finale d’un nom ou d’un adjectif qualificatif
22: Mots relatifs au travail des enfants / Écriture de deux verbes qui se suivent
23-24: Évaluation
25: Mots relatifs aux voyages et aux moyens de transport / Accord du participe passé employé sans auxiliaire
26: Mots relatifs aux moyens modernes de communication / Accord du participe passé avec « être »
27: Mots relatifs au sport / Accord du participe passé avec « avoir »
28: Mots relatifs aux vacances / Accord du participe passé avec « avoir »
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    et2: `1: La phrase déclarative / Les verbes en « er » au présent de l’indicatif
2: La phrase interrogative (1) / Les verbes en « ir » comme finir au présent de l’indicatif
3: La phrase interrogative (2) / Les verbes en « ouer » et « uer » au présent de l’indicatif
4: Les groupes obligatoires dans une phrase / Les verbes en « cer » et « ger » au présent de l’indicatif
5-6: Évaluation
7: Les éléments du GS et du GV / « Dire » et « faire » au présent de l’indicatif
8: Les éléments du groupe nominal / Le verbe « venir » au présent de l’indicatif
9: L’adjectif qualificatif / « Prendre » et « vendre » au présent de l’indicatif
10: La pronominalisation du GS / « Avoir » et « être » au présent de l’indicatif
11-12: Évaluation
13: Les articles / Les verbes du 1er groupe au futur simple
14: L’adjectif possessif / Les verbes en « ir » comme finir au futur simple de l’indicatif
15: L’adjectif démonstratif / « Mettre » et « prendre » au futur simple de l’indicatif
16: Les adjectifs numéraux cardinaux / Le verbe « aller » au futur simple de l’indicatif
17-18: Évaluation
19: Le COD / Les verbes en « er » à l’imparfait de l’indicatif
20: Le COI (1) / Les verbes en « ir » comme subir à l’imparfait de l’indicatif
21: Les pronoms personnels COD / « Avoir » et « être » à l’imparfait de l’indicatif
22: Les pronoms personnels COI / « Mettre » et « prendre » à l’imparfait de l’indicatif
23-24: Évaluation
25: L’accord de l’adjectif possessif / « Avoir » et « être » au passé composé
26: L’accord de l’adjectif démonstratif avec le nom / Les verbes en « er » comme décider et monter au passé composé
27: L’accord du verbe avec son sujet 1 / Les verbes en « ir » comme applaudir au passé composé de l’indicatif
28: L’accord du verbe avec son sujet 2 / Les verbes en « ir » comme venir au passé composé de l’indicatif
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    sciences: `1: Les actions néfastes de l’homme et leurs conséquences sur les écosystèmes
2: Évaluation / Remédiation
3-4: Les actions protectrices de l’homme sur les écosystèmes
5-6: Évaluation / Remédiation
7-8: Les grandes parties du corps humain et l’hygiène
9: Évaluation / Remédiation
10: Les organes du mouvement
11: Évaluation / Remédiation
12: Les organes des sens
13: Évaluation / Remédiation
14: Le tube digestif
15: Évaluation / Remédiation
16: L’appareil respiratoire
17-18: Évaluation / Remédiation
19: Les maladies courantes
20: Évaluation / Remédiation
21: Les vaccins et les médicaments
22-23: Évaluation / Remédiation
24-25: Le thermomètre médical
26: Évaluation / Remédiation
27: La planche graduée
28: La balance de Roberval
29-30: Évaluation / Remédiation`,
    hg: `1: Le mois
2: L’année
3: Le siècle et l’histoire
4: Évaluation
5: Remédiation
6: Les outils de représentation de l’espace
7: Le plan de la classe
8: Évaluation
9: Remédiation
10: Les Akan
11: Les Krou
12: Évaluation
13: Remédiation
14: Les cultures vivrières
15: Les cultures industrielles
16: L’élevage
17: La pêche
18: Évaluation
19: Remédiation
20: Les Gour
21: Les Mandé
22: Évaluation
23: Remédiation
24: L’artisanat
25: L’industrie
26: Le commerce intérieur
27: Le commerce extérieur
28: Évaluation
29: Remédiation
30: L’intégration des peuples
31: Évaluation
32: Remédiation`,
    edhc: `2: Les autorités administratives de mon pays
4: Le vote et la participation de l’individu à la vie de la communauté
6: Évaluation
8: Le droit à la différence et le bien-être de l’enfant
10: La liberté d’expression et la préservation de la cohésion de la communauté
12: Évaluation
14: L’honnêteté et l’insertion de l’individu dans la communauté
16: Le rôle de l’agent de la circulation et la sécurité des usagers
18: Évaluation
20: Les asphyxies et les mesures d’urgence
22: La gestion des ordures ménagères et la préservation du cadre de vie
24: Évaluation
26: Les métiers et le bien-être de l’individu : l’électricien en bâtiment
28: Évaluation`,
    aec: `1: Exploration du milieu : collection du matériel et des matériaux
3: Exploration du milieu : préparation de l’argile, des colorants, des pinceaux
5: Animation de surface : la juxtaposition
7: Production de sons : fabrication d’instruments simples de musique
9: Évaluation de l’expression plastique
11: Remédiation et renforcement
13: Peinture et décoration : technique du monotype
15: Découverte des notions de base en musique : les notes
17: Animation de surface par collage
19: Évaluation de l’expression musicale
21: Remédiation et renforcement
23: Technique de tressage : fabrication d’une corbeille
25: Appréciation des œuvres artisanales : objets utilitaires
27: Évaluation de l’expression plastique
29: Remédiation et renforcement`,
    maths: `1-2: Les nombres de 0 à 1 000 000
3: Séances de régulation
4-5: L’addition
6: Séances de régulation
7-8: La soustraction
9: Séances de régulation
10-11: La multiplication
12: Séances de régulation
13-14: La division
15: Séances de régulation
16-17: La proportionnalité
18: Séances de régulation
19: Le rectangle et le carré
20: Séances de régulation
21: Le repérage sur un quadrillage
22: Séances de régulation
23: Les longueurs
24: Séances de régulation
25: Les capacités
26: Séances de régulation
27: Les masses
28: Séances de régulation
29: Les durées
30: Séances de régulation
31-32: Révision`,
    eps: `1-3: Les 3 actions du maître
4: La course d’endurance : courir 8 minutes
5: La course d’endurance : courir 2 × 6 minutes
6: La course : courir 12 minutes à une allure régulière et modérée
7: Le maintien de l’allure de course
8: La course d’endurance : courir pendant 12 minutes
9: Activité pré-sportive : la balle au but
10: Activité pré-sportive : le touche-ballon
11: Activités à l’initiative du maître
12: La course de vitesse : tournoi triangulaire
13-14: La réaction à un signal
15: Le maintien de la vitesse
16: La course en tournoi
17-18: Activités à l’initiative du maître
19: Gymnastique : les combinaisons 1
20: Le saut en hauteur : tournoi triangulaire
21: Gymnastique : les combinaisons 2
22: Le saut en hauteur : la course d’élan, l’impulsion
23: Gymnastique : les combinaisons 3
24: Le saut en hauteur : le franchissement, la réception
25: Gymnastique : les combinaisons 4
26: Le saut en hauteur : tournoi
27: Gymnastique : les combinaisons 5
28: Évaluation
29: Gymnastique : les combinaisons 6
30-32: Activités à l’initiative du maître`,
  },
  CM1: {
    poesie: `1: Le civisme et la paix sociale : Le citoyen et l’impôt
2: Le citoyen et l’impôt (suite)
3: La paix et la tolérance
4-5: Évaluation
6: Le travail : L’agriculture
7: L’agriculture (suite)
8: Les métiers
9-10: Évaluation
11: L’environnement et la santé : La nature
12: La nature (suite)
13: Les maladies graves
14-15: Évaluation
16: Le sport et les loisirs : Le tourisme
17: Le tourisme (suite)
18: Le sport
19-20: Évaluation
21: Les droits et les devoirs : La protection de l’enfant
22: La protection de l’enfant (suite)
23: La solidarité
24-25: Évaluation
26: Les TICE : L’ordinateur
27: L’ordinateur (suite)
28: L’internet
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    lecture: `1: 2 textes en liaison avec « le citoyen et l’impôt »
2: 2 textes en liaison avec « la paix et la tolérance »
3: 2 textes en liaison avec « le traitement des conflits »
4-5: Activités d’évaluation
6: 2 textes en liaison avec « l’agriculture »
7: 2 textes en liaison avec « les métiers »
8: 2 textes en liaison avec « l’orientation et l’entrepreneuriat »
9-10: Activités d’évaluation
11: 2 textes en liaison avec « la nature et l’environnement »
12: 2 textes en liaison avec « eau et assainissement »
13: 2 textes en liaison avec « les maladies graves »
14-15: Activités d’évaluation
16: 2 textes en liaison avec « le tourisme »
17: 2 textes en liaison avec « les voyages »
18: 2 textes en liaison avec « les sports »
19-20: Activités d’évaluation
21: 2 textes en liaison avec « la protection de l’enfant »
22: 2 textes en liaison avec « la démocratie »
23: 2 textes en liaison avec « la solidarité »
24-25: Activités d’évaluation
26: 2 textes en liaison avec « les technologies de l’information et de la communication »
27: 2 textes en liaison avec « l’ordinateur »
28: 2 textes en liaison avec « l’internet »
29-30: Activités d’évaluation
31-32: Activités d’évaluation de fin de niveau`,
    eo: `1: Les différentes parties d’un récit
2: Le début d’un récit
3: La suite et la fin d’un récit
4-5: Activités d’évaluation
6: Dialogue avec un membre de la famille
7: Dialogue avec un(e) ami(e)
8: Dialogue avec un(e) adulte
9-10: Activités d’évaluation
11: Description d’un lieu non animé
12: Description d’un lieu animé
13: Description d’un objet
14-15: Activités d’évaluation
16: Informations sur le tourisme
17: Informations sur les voyages
18: Informations sur le sport
19-20: Activités d’évaluation
21: Explication d’actes de protection des enfants
22: Explications d’actes de démocratie
23: Explications d’actes de solidarité
24-25: Activités d’évaluation
26: Recommandations relatives aux technologies de l’information et de la communication
27: Recommandations relatives à l’ordinateur
28: Recommandations relatives à l’internet
29-30: Activités d’évaluation
31-32: Activités d’évaluation de fin de niveau`,
    ee: `1: Un récit
2: Le début d’un récit
3: La suite et la fin d’un récit
4-5: Évaluation
6: La lettre personnelle à une personne familière
7: La lettre personnelle à un ami
8: La lettre personnelle à un adulte
9-10: Évaluation
11: Description d’un lieu non animé
12: Description d’un lieu animé
13: Description d’un objet
14-15: Évaluation
16: Informations sur le tourisme
17: Informations sur les voyages
18: Informations sur le sport
19-20: Évaluation
21: Explication d’actes de protection d’enfants
22: Explications d’actes de démocratie
23: Explications d’actes de solidarité
24-25: Évaluation
26: Recommandations relatives aux technologies de l’information et de la communication
27: Recommandations relatives à l’ordinateur
28: Recommandations relatives à l’internet
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    et1: `1: Mots relatifs au citoyen et à l’impôt / mais, mes, mets, met
2: La racine d’un mot / Les adverbes en « ement, emment, amment »
3: Mots relatifs au traitement des conflits / Mots commençant par af, ef, of
4-5: Évaluation
6: Les préfixes / c’était, s’était, s’étaient
7: Mots relatifs aux métiers / L’adjectif verbal et le participe présent
8: Mots relatifs à l’orientation et à l’entrepreneuriat / ces, ses, c’est, s’est
9-10: Évaluation
11: Les suffixes / « leur / leurs »
12: Mots relatifs à l’eau et à l’assainissement / on, on n’
13: Mots relatifs aux maladies graves / la, là, l’a, l’as
14-15: Évaluation
16: Les familles de mots / Le féminin des adjectifs qualificatifs
17: Mots relatifs au voyage / « tout » devant un nom
18: Mots relatifs aux sports / Les adjectifs de couleur
19-20: Évaluation
21: Les synonymes / L’accord verbe-sujet
22: Mots relatifs à la démocratie / Le participe passé employé avec ou sans auxiliaire
23: Mots relatifs à la solidarité / Le participe passé avec l’auxiliaire « avoir »
24-25: Évaluation
26: Mots relatifs aux TIC / Le pluriel des noms composés
27: Mots relatifs à l’ordinateur / Le pluriel des noms terminés par « ou »
28: Mots relatifs à l’Internet / Le pluriel des noms terminés par « au, eau, eu »
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    et2: `1: La phrase simple / Les verbes des 1er et 2e groupes au présent de l’indicatif
2: La ponctuation / Les verbes des 1er et 2e groupes à l’imparfait de l’indicatif
3: Les types de phrases / Les verbes des 1er et 2e groupes au passé simple de l’indicatif
4-5: Évaluation
6: La phrase déclarative / Les verbes du 3e groupe au présent de l’indicatif
7: La phrase interrogative / Les verbes du 3e groupe à l’imparfait de l’indicatif
8: Les formes de phrases / Les verbes du 3e groupe au passé simple de l’indicatif
9-10: Évaluation
11: Les adjectifs possessifs / Les verbes des 1er et 2e groupes au futur simple de l’indicatif
12: Les adjectifs démonstratifs / Les verbes des 3 groupes au passé composé de l’indicatif
13: Les adjectifs numéraux cardinaux / « Être » et « avoir » au passé composé de l’indicatif
14-15: Évaluation
16: Le complément du nom / Les verbes pronominaux au présent de l’indicatif
17: L’adjectif qualificatif / Les verbes pronominaux à l’imparfait de l’indicatif
18: La relative / Les verbes pronominaux au passé simple de l’indicatif
19-20: Évaluation
21: Le complément d’objet direct / Les verbes du 1er groupe au présent de l’impératif
22: Le complément d’objet indirect / Les verbes du 2e groupe au présent de l’impératif
23: Le complément d’objet second / Les verbes du 3e groupe au présent de l’impératif
24-25: Évaluation
26: Les compléments circonstanciels de temps / Les verbes du 1er groupe au présent du conditionnel
27: Les compléments circonstanciels de lieu / Les verbes du 2e groupe au présent du conditionnel
28: Les compléments circonstanciels de cause, de manière / Les verbes du 3e groupe au présent du conditionnel
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    sciences: `1-2: La visite dans un milieu de vie
3: Évaluation / Remédiation
4-5: Les interactions dans un écosystème
6: Évaluation / Remédiation
7: La protection des écosystèmes
8-9: Évaluation / Remédiation
10-11: La reproduction végétative chez les plantes à fleurs
12: Évaluation / Remédiation
13-14: La reproduction des vertébrés
15-16: Évaluation / Remédiation
17: La puberté chez les êtres humains
18: Évaluation / Remédiation
19: Les grossesses précoces
20-21: Évaluation / Remédiation
22-23: Les changements d’état de l’eau
24: Évaluation / Remédiation
25: Les mélanges
26-27: Évaluation / Remédiation
28: La balance Roberval
29: Évaluation / Remédiation
30: La découverte de diverses balances
31: Évaluation / Remédiation`,
    hg: `1: L’importance de l’étude de l’histoire
2: Les sources de l’histoire
3: La chronologie
4: Évaluation
5: Remédiation
6: La géographie et son objet
7: La réalisation de la carte de Côte d’Ivoire
8: Évaluation
9: Remédiation
10: L’origine et l’organisation du royaume de Kong
11: Le déclin du royaume de Kong
12: L’origine et l’organisation du royaume de Krinjabo
13: L’évolution du royaume de Krinjabo
14: Évaluation
15: Remédiation
16: Les types de relief en Côte d’Ivoire
17: Les rapports entre l’homme et le relief en Côte d’Ivoire
18: Les types de climat en Côte d’Ivoire
19: Les rapports entre l’homme et le climat en Côte d’Ivoire
20: Évaluation
21: Remédiation
22: La chefferie chez les Tchaman
23: La chefferie chez les Krou
24: Évaluation
25: Remédiation
26: Les types de végétation en Côte d’Ivoire
27: Les rapports entre l’homme et la végétation en Côte d’Ivoire
28: Les cours d’eau en Côte d’Ivoire
29: Les eaux stagnantes en Côte d’Ivoire
30: Évaluation
31: Remédiation`,
    edhc: `2: Les droits et les devoirs
4: Les élections
6: Le Président de la République
8: Évaluation
10: Les règles de protection des civils en temps de conflits armés
12: Le droit à la protection de l’enfant
14: Évaluation
16: La solidarité et la préservation de la cohésion de la communauté
18: Les feux tricolores et la sécurité des usagers
20: Évaluation
22: Les asphyxies et les mesures d’urgence
24: La préservation de l’environnement et du cadre de vie
26: Le VIH/sida
28: Évaluation
30: Les métiers et le bien-être de l’individu
32: Évaluation`,
    aec: `1: Exploration du milieu : collection du matériel et des matériaux
3: Exploration du milieu : préparation de l’argile, des colorants, des pinceaux
5: Animation de surface : technique de la bruine
7: Découverte des notions de musique : écriture et lecture des notes
9: Évaluation de l’expression plastique
11: Remédiation et renforcement
13: Études de danse et exécution des pas de danse
15: Fabrication d’un arc musical ou d’un balafon
17: Collecte des informations sur des activités artisanales
19: Évaluation de l’expression corporelle
21: Remédiation et renforcement
23: Appréciation des productions artisanales
25: Chant en langues nationales
27: Évaluation de l’expression musicale
29: Remédiation et renforcement`,
    maths: `1: Les nombres entiers
2: Séances de régulation
3: L’addition, la soustraction
4: Séances de régulation
5: La multiplication
6: La division
7: Séances de régulation
8: Les fractions
9: Séances de régulation
10: Les nombres décimaux
11: Séances de régulation
12: La proportionnalité
13: Le pourcentage
14: Séances de régulation
15: Lecture de tableaux et de graphiques
16: Séances de régulation
17: Le rectangle et le carré
18: Séances de régulation
19: Le cercle
20: Le triangle
21: Séances de régulation
22: Le développement du cube et du pavé droit
23: Séances de régulation
24: Les masses
25: Les capacités
26: Séances de régulation
27: Les durées
28: Séances de régulation
29: La monnaie
30: Séances de régulation
31-32: Révision`,
    eps: `@CM2`,
  },
  CM2: {
    poesie: `1: La vie en communauté : poème 1
2: La vie en communauté : poème 1 (suite)
3: La vie en communauté : poème 2
4-5: Évaluation
6: Le travail : poème 1
7: Le travail : poème 1 (suite)
8: Le travail : poème 2
9-10: Évaluation
11: L’environnement et la santé : poème 1
12: L’environnement et la santé : poème 1 (suite)
13: L’environnement et la santé : poème 2
14-15: Évaluation
16: Le sport et les loisirs : poème 1
17: Le sport et les loisirs : poème 1 (suite)
18: Le sport et les loisirs : poème 2
19-20: Évaluation
21: Les droits et les devoirs : poème 1
22: Les droits et les devoirs : poème 1 (suite)
23: Les droits et les devoirs : poème 2
24-25: Évaluation
26: Le développement : poème 1
27: Le développement : poème 1 (suite)
28: Le développement : poème 2
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    lecture: `1: 2 textes en liaison avec « l’école »
2: 2 textes en liaison avec « la vie communautaire »
3: 2 textes en liaison avec « l’intégration nationale »
4-5: Activités d’évaluation
6: 2 textes en liaison avec « l’élevage et la pêche »
7: 2 textes en liaison avec « l’agriculture »
8: 2 textes en liaison avec « l’orientation et l’entrepreneuriat »
9-10: Activités d’évaluation
11: 2 textes en liaison avec « la santé et le bien-être »
12: 2 textes en liaison avec « l’eau, l’assainissement et la santé »
13: 2 textes en liaison avec « l’environnement »
14-15: Activités d’évaluation
16: 2 textes en liaison avec « le sport et les jeux »
17: 2 textes en liaison avec « les voyages »
18: 2 textes en liaison avec « les fêtes d’ici et d’ailleurs »
19-20: Activités d’évaluation
21: 2 textes en liaison avec « les droits et les devoirs de l’enfant »
22: 2 textes en liaison avec « le respect de la vie »
23: 2 textes en liaison avec « la tolérance et la non-violence »
24-25: Activités d’évaluation
26: 2 textes en liaison avec « la femme et le développement »
27: 2 textes en liaison avec « les technologies de l’information et de la communication (TIC) »
28: 2 textes en liaison avec « le civisme fiscal »
29-30: Activités d’évaluation
31-32: Évaluation de fin de niveau`,
    eo: `1-3: Le dialogue dans un récit à l’oral
4-5: Activités d’évaluation
6: L’échange avec une personne familière
7: Les propos adressés à une autorité
8: L’entretien d’embauche
9-10: Activités d’évaluation
11-13: Le portrait d’une personne en action
14-15: Activités d’évaluation
16: Les informations sur un pays
17: Les informations sur les voyages
18: Les informations sur les fêtes
19-20: Activités d’évaluation
21: L’explication des droits et des devoirs de l’enfant
22: L’explication relative à la déclaration des biens
23: L’explication relative à la paix et à la tolérance
24-25: Activités d’évaluation
26: Les recommandations relatives à la femme et au développement
27: Les recommandations relatives aux TIC
28: Les recommandations sur le caractère obligatoire de l’impôt
29-30: Activités d’évaluation
31-32: Activités d’évaluation de fin de niveau`,
    ee: `1-3: Le dialogue dans un récit
4-5: Évaluation
6: La lettre personnelle
7: La lettre administrative
8: La demande d’emploi
9-10: Évaluation
11-13: Le portrait d’une personne en action
14-15: Évaluation
16: Les informations sur les sports et les jeux
17: Les informations sur les voyages
18: Les informations sur les fêtes
19-20: Évaluation
21: L’explication des droits et des devoirs de l’enfant
22: L’explication relative à la déclaration des biens
23: L’explication relative à la paix et à la tolérance
24-25: Évaluation
26: Les recommandations relatives à la femme et au développement
27: Les recommandations relatives aux TIC
28: Les recommandations sur l’impôt
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    et1: `1: Les mots relatifs à l’école / Les noms féminins terminés par « é »
2: Le préfixe / Orthographe de « quand », « quant », « qu’en »
3: Les mots relatifs à l’intégration nationale / Orthographe de « mais », « mes », « mets », « met », « mai »
4-5: Évaluation
6: Les mots relatifs à l’élevage ou à la pêche / Orthographe de « leur / leurs »
7: Le suffixe / Orthographe de « se / ce »
8: Les mots relatifs à l’orientation et à l’entrepreneuriat / Orthographe de « on / ont », « a / à »
9-10: Évaluation
11: Les mots relatifs à la santé et au bien-être / Orthographe de « lequel », « laquelle », « lesquels », « lesquelles »
12: Les synonymes / Orthographe de « ni / n’y »
13: Les mots relatifs à l’environnement / Orthographe de « si / s’y »
14-15: Évaluation
16: Les mots relatifs au sport et aux jeux / Accord du participe passé employé avec l’auxiliaire être et sans auxiliaire
17: Les contraires / Le participe passé employé avec l’auxiliaire « avoir »
18: Les mots relatifs aux fêtes / Accord du verbe avec son sujet
19-20: Évaluation
21: Les mots relatifs aux droits et aux devoirs de l’enfant / Les adjectifs de couleur
22: Les noms composés / « tout » devant un adjectif qualificatif
23: Les mots relatifs à la tolérance et à la non-violence / L’adjectif verbal et le participe présent
24-25: Évaluation
26: Les mots relatifs à la femme et au développement / Le pluriel des mots terminés par « al / ail »
27: Les homonymes / Le pluriel des noms terminés par « eau, au, eu, ou »
28: Les mots relatifs au civisme fiscal / Le pluriel des noms composés
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    et2: `1: Les types de phrases / Les verbes du 1er et du 2e groupe au présent de l’indicatif
2: Les formes de phrases / Les verbes du 3e groupe au présent de l’indicatif
3: La phrase simple et la phrase complexe / Les verbes en « eler » et en « eter » au présent de l’indicatif
4-5: Évaluation
6: Le groupe verbal / Les verbes du 1er et du 2e groupe au présent du conditionnel
7: Les COD et COI / Les verbes du 3e groupe au présent du conditionnel
8: Le COS / Les verbes « avoir » et « être » au présent du conditionnel
9-10: Évaluation
11: Les pronoms / Les verbes du 1er et du 2e groupe à l’imparfait de l’indicatif
12: L’adjectif qualificatif, fonction / Les verbes du 3e groupe à l’imparfait de l’indicatif
13: Le complément du nom / Les verbes du 1er et du 2e groupe au passé simple de l’indicatif
14-15: Évaluation
16: Le discours direct et le discours indirect / Les verbes des 3 groupes au futur simple de l’indicatif
17: La voix active et la voix passive / Les verbes pronominaux au futur simple de l’indicatif
18: Les conjonctions de coordination / « Avoir » et « être » aux temps simples de l’indicatif
19-20: Évaluation
21: La proposition indépendante / Le passé composé de l’indicatif
22: La proposition subordonnée relative / Le plus-que-parfait de l’indicatif
23: La proposition subordonnée complétive / « Avoir » et « être » au passé composé et au plus-que-parfait de l’indicatif
24-25: Évaluation
26: La proposition subordonnée circonstancielle de temps / Les verbes du 1er et du 2e groupe au présent du subjonctif
27: La proposition subordonnée circonstancielle de cause / Les verbes du 3e groupe au présent du subjonctif
28: La proposition subordonnée circonstancielle de but / Les verbes des 3 groupes au présent de l’impératif
29-30: Évaluation
31-32: Évaluation de fin de niveau`,
    sciences: `1: Le réseau alimentaire
2: La pyramide alimentaire
3-4: Évaluation / Remédiation
5-6: L’alimentation
7: Évaluation / Remédiation
8: L’appareil digestif et le trajet des aliments
9: Évaluation / Remédiation
10: La respiration
11: Évaluation / Remédiation
12-13: Le sang dans l’organisme
14-15: Évaluation / Remédiation
16: Les agressions du système nerveux
17: Évaluation / Remédiation
18-19: Quelques maladies chez l’homme
20: Les moyens de défense de l’organisme
21-22: Évaluation / Remédiation
23: Le circuit électrique
24: Un circuit électrique domestique et ses dangers
25-26: Évaluation / Remédiation
27: La fabrication d’une balance
28: Évaluation / Remédiation
29: La tare et la pesée simple
30: Évaluation / Remédiation`,
    hg: `1: Les premiers contacts entre la France et la Côte d’Ivoire
2: La traite atlantique
3: Évaluation
4: Remédiation
5: Les caractéristiques de la population ivoirienne
6: Les problèmes de la population ivoirienne
7: Les villes de Côte d’Ivoire
8: Évaluation
9: Remédiation
10: La pénétration de la France en Côte d’Ivoire
11: Les foyers de résistance à la pénétration française
12: L’organisation administrative de la colonie
13: L’exploitation économique de la colonie
14: Évaluation
15: Remédiation
16: Les cultures vivrières en Côte d’Ivoire
17: Les cultures industrielles en Côte d’Ivoire
18: L’élevage en Côte d’Ivoire
19: La pêche en Côte d’Ivoire
20: Évaluation
21: Remédiation
22: Les acteurs de l’indépendance
23: Les étapes de l’indépendance
24: L’ère du parti unique de 1960 à 1990
25: Les progrès de la démocratie depuis 1990
26: Évaluation
27: Remédiation
28: L’exploitation forestière en Côte d’Ivoire
29: L’industrie en Côte d’Ivoire
30: Le commerce en Côte d’Ivoire
31: Évaluation
32: Remédiation`,
    edhc: `2: L’impôt
4: La démocratie
6: L’Assemblée nationale
8: Évaluation
10: Les enfants-soldats
12: Les droits à la participation de l’enfant
14: Évaluation
16: L’hospitalité et la préservation de la cohésion de la communauté
18: Les règles de la traversée à une intersection et la sécurité des usagers
20: Évaluation
22: Les intoxications aux produits phytosanitaires et caustiques
24: L’entretien des équipements publics et la préservation du cadre de vie
26: Les grossesses précoces
28: Évaluation
30: Les métiers du milieu
32: Évaluation`,
    aec: `1: Exploration du milieu : collection du matériel et des matériaux
3: Exploration du milieu : préparation de l’argile, des colorants, des pinceaux
5: Animation de surface : technique des ombres et lumière (pochoir)
7: Découverte des notions de musique : écriture et lecture des notes
9: Évaluation de l’expression plastique
11: Remédiation et renforcement
13: Études des danses et exécution des pas de danse
15: Fabrication des œuvres en volume
17: Étude des instruments simples de musique
19: Évaluation de l’expression musicale
21: Remédiation et renforcement
23: Réalisation des œuvres artisanales : technique de la teinture
25: Appréciation des productions artisanales
27: Évaluation de l’expression plastique
29: Remédiation et renforcement`,
    maths: `1: Les fractions
2: Séances de régulation
3-4: Les opérations et les nombres décimaux
5: Séances de régulation
6: La vérification d’un résultat + régulation
7-8: La proportionnalité
9: Séances de régulation
10: Lecture de tableaux et de graphiques + régulation
11: Le partage en parts inégales
12: Séances de régulation
13: Le triangle
14: Séances de régulation
15: La pyramide + régulation
16: Le cylindre + régulation
17: La mesure de masse + régulation
18: La mesure de capacité + régulation
19-20: La mesure d’aires
21: Séances de régulation
22-23: Le périmètre des figures planes
24: Séances de régulation
25-26: L’aire de la surface des figures planes
27: Séances de régulation
28: La facture + régulation
29: La monnaie
30: Séances de régulation
31-32: Révision`,
    eps: `1-3: Les 3 actions du maître
4: La course d’endurance : courir 12 minutes
5: La course d’endurance : courir 2 × 6 minutes
6: La course : courir 12 minutes à une allure régulière et modérée
7: Le maintien de l’allure de course
8: La course d’endurance : courir pendant 12 minutes
9: La course de vitesse : tournoi triangulaire
10-11: La réaction à un signal
12: Le maintien de la vitesse
13: L’arrivée
14: La course de vitesse en tournoi
15: Évaluation
16: Lancer de poids : tournoi
17: Tenue de l’engin
18: Projection
19: Gymnastique : les combinaisons 1
20: Le saut en hauteur : tournoi triangulaire
21: Gymnastique : les combinaisons 2
22: Le saut en hauteur : la course d’élan, l’impulsion
23: Gymnastique : les combinaisons 3
24: Le saut en hauteur : le franchissement, la réception
25: Gymnastique : les combinaisons 4
26: Le saut en hauteur : tournoi
27: Gymnastique : les combinaisons 5
28: Évaluation
29: Gymnastique : les combinaisons 6
30-32: Activités extrascolaires`,
  },
};
