# Comment Lancer ARAMIS Localement

## 📋 Prérequis

Avant de commencer, assurez-vous que vous avez installé:

- **Node.js** 20+ ([https://nodejs.org](https://nodejs.org))
- **pnpm** 9+ (gestionnaire de paquets) — Installez avec: `npm install -g pnpm`
- **PostgreSQL** 14+ ([https://www.postgresql.org](https://www.postgresql.org))

Vérifiez les versions:
```bash
node --version      # Doit être v20.x ou plus
pnpm --version      # Doit être 9.x ou plus
psql --version      # Doit être postgres 14+
```

---

## 1️⃣ Configuration de la Base de Données

### Créer une base PostgreSQL

```bash
# Ouvrir PostgreSQL (Windows)
psql -U postgres

# Ou macOS/Linux:
sudo -u postgres psql
```

Exécutez ces commandes SQL:
```sql
-- Créer la base de données
CREATE DATABASE aramis;

-- Vérifier (optionnel)
\l

-- Quitter
\q
```

### Récupérer la chaîne de connexion

```bash
# Format: postgresql://user:password@host:port/database
# Exemple:
# postgresql://postgres:password@localhost:5432/aramis
```

---

## 2️⃣ Configuration des Variables d'Environnement

Naviguez dans le répertoire du projet:

```bash
cd "C:\Perso\Data Science\MVP_3.0"
```

Créez un fichier `.env.local`:

### Option A: Mode Développement Local (Recommandé)

```bash
# Windows PowerShell
@"
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/aramis
NODE_ENV=development
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001

# Optionnel (laissez vide pour mode local)
R2_ENDPOINT=
R2_BUCKET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=

# Optionnel (laissez vide pour mock mode)
ARAMIS_BINARY_PATH=

# Configuration de travail
RUN_WORKDIR=/tmp/aramis-runs
SESSION_SECRET=my-secret-key-min-32-characters-long-xyz
WORKER_HEARTBEAT_TTL_SECONDS=300
MAX_UPLOAD_MB=500
MAX_RUN_WALLCLOCK_MINUTES=1440
"@ | Out-File -Encoding UTF8 .env.local
```

### Option B: Avec Docker PostgreSQL (Plus simple)

Si PostgreSQL n'est pas installé, utilisez Docker:

```bash
# Lancer un conteneur PostgreSQL
docker run --name aramis-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=aramis \
  -p 5432:5432 \
  -d postgres:14

# Chaîne de connexion:
# postgresql://postgres:postgres@localhost:5432/aramis
```

---

## 3️⃣ Installation des Dépendances

```bash
cd "C:\Perso\Data Science\MVP_3.0"
pnpm install
```

Cela va:
- Installer tous les paquets npm
- Créer les dossiers `node_modules` et `.pnpm`
- Lier les packages internes (workspace)

---

## 4️⃣ Lancer les Services

### Option A: Mode Développement (Tous les services en parallèle)

```bash
cd "C:\Perso\Data Science\MVP_3.0"
pnpm dev
```

Cela démarre:
- **API** (port 3001) — Backend Hono + PostgreSQL
- **Web** (port 3000) — Frontend Next.js
- **Worker** (en arrière-plan) — Traite les runs
- **Database** — Migrations auto-exécutées

Attendez le message:
```
✓ API server running on http://localhost:3001
✓ Web app ready at http://localhost:3000
```

### Option B: Lancer les services individuellement

**Terminal 1 — API:**
```bash
cd apps/api
pnpm dev
# → http://localhost:3001
```

**Terminal 2 — Web:**
```bash
cd apps/web
pnpm dev
# → http://localhost:3000
```

**Terminal 3 — Worker (optionnel, pour exécution réelle):**
```bash
cd apps/worker
pnpm dev
```

---

## 5️⃣ Accéder à l'Application

Ouvrez votre navigateur:

### **http://localhost:3000**

Vous serez automatiquement redirigé vers `/login` (pas d'authentification).

---

## 🔐 Se Connecter

### Identifiants de Demo

```
Email:    demo@aramis.ai
Password: demo123
```

Ou admin:
```
Email:    admin@aramis.ai
Password: admin123
```

Après connexion → Vous arrivez à la page `/runs` (liste vide au départ).

---

## 📊 Tester le Flux Complet

### 1. Créer un Dataset

Cliquez sur **"Create New Run"** → Uploadez un fichier CSV:

```csv
id,feature1,feature2,target
1,0.1,0.2,1
2,0.3,0.4,0
3,0.5,0.6,1
4,0.7,0.8,0
```

L'API retourne un ID de dataset → Notez-le.

### 2. Créer une Exécution

Formulaire:
- **Project**: Default
- **Train Dataset**: Sélectionnez le dataset uploadé
- **Test Dataset**: (optionnel)
- **Target Column**: `target`
- **Task Type**: `classification`
- **Metric**: `auc`
- **CV Strategy**: `stratified_kfold`
- **Models**: Sélectionnez au moins un (ex: logistic_regression)

Cliquez **"Create Run"** → Run créé en statut `QUEUED`

### 3. Observer les Mises à Jour en Temps Réel

Cliquez **"View"** sur le run → Page de détail.

Vous verrez:
- **Statut**: QUEUED → RUNNING → COMPLETED
- **Connexion en Temps Réel**: Indicateur vert "Real-time connected"
- **Score Meilleur**: S'affiche après exécution

### 4. Annuler une Exécution

Si le run est en QUEUED ou RUNNING:
- Cliquez **"Cancel Run"**
- Confirmez
- Le statut devient CANCELLED

### 5. Supprimer une Exécution

Si le run est COMPLETED/FAILED/CANCELLED:
- Retournez à la liste `/runs`
- Cliquez **"Delete"** sur la ligne
- Confirmez
- Le run disparaît de la liste

---

## 🧪 Tester les Endpoints API Directement

### Login
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@aramis.ai","password":"demo123"}' \
  -c cookies.txt
```

Réponse:
```json
{
  "user": {
    "id": "user-uuid",
    "email": "demo@aramis.ai",
    "role": "demo_user"
  },
  "token": "hex-token-string"
}
```

### Vérifier l'Authentification
```bash
curl http://localhost:3001/auth/me \
  -b cookies.txt
```

### Lister les Runs
```bash
curl http://localhost:3001/runs
```

### Uploader un Dataset
```bash
curl -X POST http://localhost:3001/datasets/upload \
  -b cookies.txt \
  -F "file=@train.csv" \
  -F "name=my-dataset"
```

### Créer une Exécution
```bash
curl -X POST http://localhost:3001/runs \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "default",
    "trainDatasetId": "dataset-uuid",
    "testDatasetId": null,
    "targetColumn": "target",
    "taskType": "classification",
    "metric": "auc",
    "cvStrategy": "stratified_kfold",
    "modelFamilies": ["logistic_regression"]
  }'
```

### Annuler une Exécution
```bash
curl -X PATCH http://localhost:3001/runs/run-uuid/cancel \
  -b cookies.txt
```

### Supprimer une Exécution
```bash
curl -X DELETE http://localhost:3001/runs/run-uuid \
  -b cookies.txt
```

---

## 🔍 Débogage

### Logs en Temps Réel

Les logs s'affichent dans chaque terminal (`pnpm dev`):
- **API**: Requêtes HTTP, migrations DB
- **Web**: Erreurs build, HMR updates
- **Worker**: Exécution des runs, téléchargement datasets

### Problèmes Courants

#### ❌ "Cannot connect to PostgreSQL"
```bash
# Vérifiez que PostgreSQL est en cours d'exécution
psql -U postgres -c "SELECT 1"

# Vérifiez la chaîne DATABASE_URL dans .env.local
```

#### ❌ "Port 3000 already in use"
```bash
# Trouvez le processus qui utilise le port
lsof -i :3000  # macOS/Linux
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess  # Windows

# Tuez-le ou changez le port
PORT=3002 pnpm dev
```

#### ❌ "Module not found"
```bash
# Réinstallez les dépendances
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

#### ❌ "ARAMIS binary not found"
C'est normal! Le système fonctionne en **mode mock** (génère des scores fictifs 0.85-0.95).

Pour utiliser le vrai ARAMIS:
1. Téléchargez le binaire
2. Définissez `ARAMIS_BINARY_PATH=/path/to/aramis` dans `.env.local`

---

## 📁 Structure des Fichiers Générés

Après un premier run:
```
/tmp/aramis-runs/
├── run-uuid-1/
│   ├── train.csv          (dataset téléchargé)
│   ├── test.csv           (si fourni)
│   ├── config.toml        (configuration ARAMIS)
│   └── output/            (artefacts résultats)
├── run-uuid-2/
└── ...

/tmp/aramis-storage/
└── datasets/
    ├── dataset-uuid-1.csv (fichiers uploadés)
    └── dataset-uuid-2.csv
```

---

## 🛑 Arrêter les Services

Appuyez sur `Ctrl+C` dans chaque terminal.

Ou tuez tous les processus Node:
```bash
# macOS/Linux
pkill -f "node"

# Windows PowerShell
Get-Process node | Stop-Process -Force
```

---

## ✅ Checklist de Démarrage

- [ ] PostgreSQL est en cours d'exécution
- [ ] `.env.local` créé avec DATABASE_URL correct
- [ ] `pnpm install` complété
- [ ] `pnpm dev` démarre tous les services
- [ ] http://localhost:3000 accessible
- [ ] Connexion avec demo@aramis.ai / demo123
- [ ] Page `/runs` visible et vide
- [ ] Upload CSV → Créer run → Voir mises à jour en temps réel

---

## 🎯 Cas d'Usage Rapides

### Test Simple (5 minutes)
```bash
# 1. Démarrer les services
pnpm dev

# 2. Ouvrir http://localhost:3000
# 3. Login avec demo@aramis.ai / demo123
# 4. Cliquer "New Run"
# 5. Uploader CSV simple
# 6. Voir le run en COMPLETED avec score fictif
```

### Test Complet (15 minutes)
```bash
# Ajouter: cancel, delete, multi-runs, filtres
```

### Développement Local
```bash
# Les fichiers modifiés rechargent auto (HMR)
# Modifiez src/ et voyez les changements en temps réel
```

---

## 📞 Support

Si vous rencontrez des problèmes:

1. Vérifiez **les logs** dans les terminaux
2. Consultez **IMPLEMENTATION_SUMMARY.md** pour l'architecture
3. Vérifiez **.env.local** — tous les paramètres requis sont présents

---

**Prêt à lancer! 🚀**
