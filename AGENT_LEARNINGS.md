\# AGENT\_LEARNINGS.md — Journal d'apprentissage ARAMIS

> Référencé par `./CLAUDE.md` → section `\[SELF-IMPROVEMENT]`

> \*\*Lu en priorité absolue au démarrage de chaque session\*\*, avant toute action.

> Ne jamais supprimer une entrée. Ajouter uniquement en bas du fichier.



\---



\## \[CONVENTIONS]



\### Quand créer une entrée

\- Après toute hallucination ou invention non fondée sur le code ou la spec.

\- Après toute régression introduite par un patch (tests qui régressent, gate qui échoue).

\- Après tout mauvais choix architectural identifié a posteriori.

\- Après tout débordement de contexte (context overflow, état partagé mal géré).

\- Après toute violation contractuelle involontaire (HashMap, println!, PII, artefact hors Annex B, etc.).



\### Quand NE PAS créer une entrée

\- Corrections mineures de style ou de formatage.

\- Erreurs de frappe sans impact sur le comportement.

\- Ambiguïtés spec résolues sans incident (les documenter dans `./tasks/lessons.md`).



\### Format obligatoire d'une entrée



Chaque entrée doit être \*\*autonome et compréhensible sans contexte extérieur\*\*.



\~\~\~markdown

\## Iteration #N — <Titre court décrivant l'erreur>

> Date : YYYY-MM-DD | Modèle : Sonnet 4.6 | Opus 4.6

> Incrément : <P1.x / P2.x / …>



\### Mistake Made

\- \*Description :\* <Ce qui s'est passé concrètement, sans ambiguïté.>

\- \*Impact :\* <Conséquence mesurable : gate fail, test drop X%, régression phase Y, etc.>

```rust

// Code ou pattern illustrant le problème

```



\### Pattern to Avoid

\- \*Pattern :\* <Anti-pattern identifié, formulé comme une règle générale.>

\- \*Risk :\* <Race condition / context overflow / violation contractuelle / régression / etc.>

```rust

// AVOID THIS

```



\### Better Approach

\- \*Recommendation :\* <Solution recommandée, concrète et actionnable.>

\- \*Implementation :\* <Détail technique si pertinent.>

```rust

// Better Approach

```

\~\~\~



\### Règles de gestion du fichier

\- \*\*PAS DE GIT.\*\* Écrire directement sur disque.

\- Sauvegarde avant modification = `./AGENT\_LEARNINGS.md.bak`, supprimer après validation.

\- Incrémenter #N séquentiellement. Ne jamais réutiliser un numéro.

\- Entrées les plus récentes \*\*en bas\*\*. Ne jamais réordonner.

\- Un seul sujet par entrée. Si deux erreurs distinctes → deux entrées séparées.



\---



\## \[ENTRÉES]



<!-- Les entrées sont ajoutées ici, en bas, au fil des sessions. -->

<!-- Format : voir \[CONVENTIONS] ci-dessus. -->

<!-- Premier démarrage : ce fichier est vide, c'est normal. -->

