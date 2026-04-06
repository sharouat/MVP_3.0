# ARAMIS — Architecture web V1 complète (prospects, faible coût)

## 1. But de cette architecture

Cette architecture définit une **V1 web sécurisée raisonnablement, fiable pour des démonstrations, peu coûteuse et évolutive**, afin de transformer ARAMIS d’un moteur CLI local en une application web montrable à des prospects.

Cette architecture **n’est pas la cible entreprise finale**. Elle est pensée pour :
- être mise en ligne rapidement,
- éviter les erreurs d’architecture irréversibles,
- limiter le coût récurrent,
- offrir une UX sérieuse,
- préparer une montée en gamme future.

## 2. Contexte technique initial

Le code ARAMIS fourni est aujourd’hui :
- un moteur Rust batch,
- lancé en CLI,
- orienté fichier/config,
- sans serveur HTTP,
- sans auth,
- sans API réseau,
- sans multi-utilisateur,
- sans modèle de job réseau.

Conséquence : la bonne stratégie n’est pas “mettre un site devant le binaire”.
La bonne stratégie est de créer une **plateforme web légère d’orchestration** autour du moteur.

## 3. Principes directeurs

### 3.1 Principes produit
- UX claire et crédible
- progression et ETA visibles
- erreurs précises
- aucun plantage visible côté utilisateur
- paramétrage simple avec defaults intelligents
- comparaison de runs facile

### 3.2 Principes techniques
- séparation frontend / API / worker
- persistance durable des états
- stockage artefacts hors disque local éphémère
- worker isolé du trafic HTTP
- coûts fixes faibles
- dette technique acceptable mais contrôlée



## 3.3 Principes d'expérience visuelle et commerciale

Cette V1 n'a pas seulement vocation à être utilisable. Elle doit aussi être **agréable à regarder, conviviale et attractive** afin de créer une bonne première impression chez des prospects.

### Exigences non négociables
- les écrans critiques doivent être **visuellement polis et démonstrables** ;
- aucun écran cœur de produit ne doit ressembler à un outil interne brut ;
- les formulaires doivent être **guidés, rassurants et peu intimidants** ;
- les graphes doivent être **clairs, élégants et immédiatement compréhensibles** ;
- les états de chargement, vides et d'erreur doivent eux aussi être soignés ;
- l'application doit inspirer la confiance dès les premières secondes.

### Style visuel recommandé
- esthétique B2B moderne et sobre ;
- hiérarchie visuelle forte ;
- typographie lisible ;
- espacements confortables ;
- cartes, tableaux et panneaux propres ;
- couleurs professionnelles et limitées ;
- animations légères uniquement au service de la compréhension.

### Ce qu'il faut éviter
- écrans trop bruts ou “dev tool” ;
- formulaires longs et techniques en façade ;
- graphes ternes ou agressifs ;
- surcharge de blocs sans respiration ;
- effets visuels gadget qui nuisent à la lisibilité.

## 4. Vue d’ensemble

```text
Browser
  -> Cloudflare Pages (frontend)
  -> Railway API
      -> Neon Postgres
      -> Cloudflare R2
      -> Railway Worker
           -> ARAMIS CLI process
           -> local ephemeral workspace
           -> push artefacts to R2
           -> update runs/events in Postgres
```

## 5. Composants

## 5.1 Frontend

### Rôle
- interface utilisateur,
- pages web,
- navigation,
- dashboard runs,
- création de run,
- lecture progression,
- comparaison,
- diagnostics,
- artefacts.

### Technologie recommandée
- Next.js / React
- TypeScript
- TanStack Query
- composant UI sobres

### Hébergement
- Cloudflare Pages

### Pourquoi
- coût faible,
- très bon temps de réponse global,
- déploiement simple,
- excellent pour une V1 démonstration,
- bon support d'une interface visuellement attractive et très réactive.

### Exigences UX/visuelles pour le frontend
- design system cohérent ;
- composants sobres mais élégants ;
- tables, cartes et formulaires visuellement soignés ;
- écrans vides/chargement/erreur non négligés ;
- charts avec légendes persistantes, annotations lisibles et rendu demo-ready.

## 5.2 API

### Rôle
- auth / session,
- validation d’entrée,
- création des runs,
- lecture des runs,
- agrégation des métadonnées,
- génération des URLs artefacts,
- endpoints compare/diagnostics,
- estimation ETA pré-run,
- lecture d’état live.

### Contraintes
- pas d’exécution lourde dans l’API,
- pas de dépendance à la mémoire locale pour l’état durable,
- réponses rapides,
- API idempotente quand possible.

### Hébergement
- Railway service 1

## 5.3 Worker

### Rôle
- consommer les jobs,
- générer config effective,
- préparer le workspace,
- lancer le binaire ARAMIS,
- surveiller l’exécution,
- mettre à jour progression/ETA,
- capturer erreurs,
- pousser artefacts sur R2,
- finaliser le run.

### Contraintes
- 1 job à la fois au début,
- isolation de workspace,
- timeouts,
- récupération d’échec,
- heartbeat.

### Hébergement
- Railway service 2

## 5.4 Base de données

### Rôle
- source de vérité des métadonnées applicatives.

### Tables principales
- users
- sessions
- projects
- datasets
- runs
- run_steps
- run_events
- run_errors
- queued_jobs
- artefacts
- parameter_sets
- eta_history

### Hébergement
- Neon Postgres

## 5.5 Stockage artefacts

### Rôle
- stocker les fichiers produits et consommés :
  - rapports,
  - manifests,
  - logs exportables,
  - sorties CSV,
  - sidecars JSON,
  - diagnostics,
  - previews.

### Hébergement
- Cloudflare R2

## 6. Modèle d’exécution

## 6.1 Cycle d’un run
1. utilisateur soumet un run
2. API valide et persiste le run
3. API calcule defaults + ETA pré-run
4. utilisateur confirme
5. API crée un enregistrement de job
6. worker poll la queue DB
7. worker verrouille un job
8. worker crée workspace local isolé
9. worker prépare fichiers d’entrée/config
10. worker exécute ARAMIS
11. worker remonte états et événements
12. worker charge artefacts dans R2
13. worker met à jour la DB
14. frontend lit l’état via polling ou SSE/WebSocket ultérieur

## 6.2 Pourquoi ce modèle
- robuste à faible échelle,
- peu coûteux,
- évite que le site web se bloque,
- assez bon pour démonstration,
- extensible vers vraie queue plus tard.

## 7. Queue V1

## 7.1 Choix
Queue simple dans Postgres.

## 7.2 Motivation
- pas de coût supplémentaire,
- faible complexité,
- très suffisant pour V1.

## 7.3 Mécanisme
- table `queued_jobs`
- worker poll régulier
- lock transactionnel
- retry limité
- marquage de stale jobs si heartbeat expiré

## 7.4 Limites
- pas idéal pour très forte charge,
- pas idéal pour beaucoup de workers concurrents,
- pas idéal pour scale horizontal avancé.

## 8. Sécurité V1

## 8.1 Menaces réalistes
- accès non autorisé à l’admin ou aux runs,
- upload de fichiers non prévus,
- paramètres invalides,
- exécution abusive,
- fuite d’artefacts,
- exposition de secrets,
- démos publiques non protégées.

## 8.2 Mesures minimales obligatoires
- HTTPS partout
- auth obligatoire sur les zones privées
- comptes restreints
- secrets en variables d’environnement
- validation de schéma sur toutes les requêtes critiques
- taille max uploadée
- type MIME + extension + validation logique
- pas d’accès direct du frontend au bucket privé
- URLs signées ou endpoints proxy pour artefacts
- rate limiting léger sur auth / upload / run creation

## 8.3 Ce qu’on n’implémente pas tout de suite
- SSO entreprise
- RBAC complexe
- private networking
- WAF avancé spécifique
- isolation multi-tenant stricte

## 9. Fiabilité V1

## 9.1 Exigence non négociable
L’utilisateur ne doit jamais voir une fermeture brutale de l’interface ou une disparition silencieuse du contexte.

## 9.2 Cas gérés
- validation error
- input error
- worker timeout
- ARAMIS exit code != 0
- artefact manquant
- DB temporairement indisponible
- worker crash
- run heartbeat perdu

## 9.3 Stratégie
- dernier état connu conservé en DB
- run garde un statut explicite
- écran reste consultable
- artefacts déjà présents restent ouvrables
- actions visibles : retry, duplicate, open diagnostics

## 10. Performance V1

## 10.1 Ce qui compte vraiment
- temps de chargement frontend,
- temps jusqu’au premier feedback après lancement,
- temps d’ouverture de la page runs,
- temps d’ouverture d’un run,
- fluidité des pages de comparaison.

## 10.2 Ce qui ne doit pas être fait
- relire/parcourir tous les fichiers R2 à chaque ouverture,
- parser des `.txt` bruts côté navigateur,
- recalculer les summaries à la volée à chaque fois,
- bloquer l’API en attendant un traitement long.

## 10.3 Ce qu’il faut faire
- persister des sidecars JSON structurés,
- persister les summaries en DB,
- paginer les listes,
- indexer les colonnes utiles,
- limiter la fréquence de polling,
- envoyer uniquement les champs utiles à l’UI.

## 11. ETA et progression

## 11.1 Pré-run ETA

### Inputs utiles
- taille train/test
- nb colonnes
- task type
- familles de modèles activées
- modes activés (pseudo-label, ensemble, etc.)
- historique de runs comparables

### Si peu d’historique
- plage large
- confiance faible

## 11.2 In-run ETA

### Inputs utiles
- phases connues
- temps écoulé réel
- temps historique par phase
- progression des artefacts / événements
- correction dynamique

### Affichage obligatoire
- percent complete
- elapsed
- estimated remaining
- estimated total
- confidence
- phase active

## 11.3 Honnêteté
Interdit de montrer une ETA précise si elle ne l’est pas.

## 12. Modèle de données minimal

## 12.1 users
- id
- email
- role
- created_at

## 12.2 projects
- id
- name
- slug
- created_at

## 12.3 datasets
- id
- project_id
- name
- storage_key
- row_count_estimate
- column_count_estimate
- schema_json
- created_at

## 12.4 runs
- id
- project_id
- created_by
- status
- task_type
- metric
- progress_percent
- eta_total_seconds
- eta_remaining_seconds
- eta_confidence
- started_at
- finished_at
- current_phase
- error_code
- error_message
- best_score
- config_snapshot_json

## 12.5 run_steps
- id
- run_id
- phase_code
- status
- started_at
- finished_at
- duration_ms

## 12.6 run_events
- id
- run_id
- ts
- event_type
- payload_json

## 12.7 artefacts
- id
- run_id
- artefact_type
- storage_key
- content_type
- size_bytes
- created_at
- source_phase

## 12.8 queued_jobs
- id
- run_id
- status
- attempts
- locked_by
- locked_at
- available_at
- payload_json

## 13. API logique

## 13.1 Endpoints minimaux
- `POST /auth/login`
- `POST /auth/logout`
- `GET /projects`
- `POST /projects`
- `GET /runs`
- `GET /runs/:id`
- `POST /runs/estimate`
- `POST /runs`
- `POST /runs/:id/cancel`
- `POST /runs/:id/duplicate`
- `GET /runs/:id/events`
- `GET /runs/:id/artefacts`
- `GET /runs/:id/metrics`
- `GET /runs/:id/diagnostics`
- `POST /compare`
- `POST /datasets/upload`

## 13.2 Contrats critiques
- `/runs/estimate` doit retourner defaults + ETA + confiance
- `/runs` ne doit jamais lancer le calcul directement dans la requête HTTP
- `/runs/:id` doit exposer état, progression, ETA, erreurs, artefacts synthétiques

## 14. UX web attendue

## 14.1 Pages V1
- Login
- Runs
- New Run
- Run Overview
- Run Progress
- Run Metrics
- Run Diagnostics
- Run Artefacts
- Compare Runs

## 14.2 Contraintes UX
- graphes lisibles sans hover
- progression toujours visible
- ETA toujours visible si run actif
- erreurs précises
- aucune fermeture brutale
- defaults intelligents pour paramètres visibles
- standard mode simple / expert mode replié

## 15. Observabilité V1

## 15.1 Logs
- logs API structurés
- logs worker structurés
- capture code retour ARAMIS

## 15.2 Metrics minimales
- runs créés/jour
- runs actifs
- durée moyenne
- échec par type
- temps moyen vers premier feedback

## 15.3 Traces
Optionnel en V1. Pas critique.

## 16. Sauvegarde et reprise

## 16.1 Base
- Neon fournit les bases de restauration de sa plateforme ; pour V1, garder cela simple.

## 16.2 Artefacts
- bucket versionné si possible plus tard ; pour V1, au moins structure stable des clés.

## 16.3 Reprise run
Pas de reprise d’exécution intra-phase en V1.
Mais :
- duplicate run
- relaunch run
- re-open failed run
- preserve diagnostics

## 17. Limites assumées de la V1

- pas de multi-tenant sérieux,
- pas de queue dédiée,
- pas de scale très élevé,
- pas de private networking,
- pas de SSO entreprise,
- pas de SLA,
- pas de vraie orchestration distribuée.

## 18. Chemin d’évolution

### Passage V2 / premiers clients
- broker dédié
- worker plus isolé
- auth plus forte
- RBAC projet
- observabilité renforcée
- déploiement dédié par client

### Passage V3 / production sérieuse
- infra dédiée/VPC
- storage plus gouverné
- secrets managés plus stricts
- monitoring complet
- failover plus travaillé

## 19. Conclusion

La bonne V1 n’est pas une version “petite mais bancale”.
La bonne V1 est une version :
- simple,
- peu chère,
- proprement séparée,
- démontrable,
- et compatible avec une montée en gamme.

Cette architecture fait précisément cela.


## 14. Exigences d'interface, convivialité et attractivité

Pour cette V1 prospects, la qualité perçue de l'interface est un sujet de premier rang.

### 14.1 Objectif
L'application doit donner l'impression d'un produit :
- mature,
- agréable,
- rassurant,
- bien conçu,
- prêt à être utilisé par de vrais clients.

### 14.2 Implications concrètes
- le mode standard doit proposer des paramètres déjà préremplis quand c'est raisonnable ;
- la configuration doit utiliser préférentiellement des listes déroulantes, cases à cocher, toggles et champs validés ;
- les écrans de progression doivent être beaux **et** informatifs ;
- les dashboards de runs doivent être denses mais respirants ;
- les états d'échec ne doivent jamais être laids ou désorganisés.

### 14.3 Exigences sur les graphes
- titre explicite ;
- légende visible ;
- palette sobre ;
- annotation des points clés ;
- lecture possible sans hover ;
- rendu visuellement propre en démonstration.

### 14.4 Exigences sur les formulaires
- minimum de texte libre ;
- valeurs par défaut rassurantes ;
- mode expert replié ;
- messages d'aide courts ;
- distinction visible entre défaut recommandé et override manuel.

### 14.5 Critère simple
Si un prospect voit l'écran pendant 5 secondes, il doit penser :
“c'est clair, ça a l'air sérieux, et c'est agréable à utiliser.”
