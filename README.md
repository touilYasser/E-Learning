# 🎓 Plateforme E-Learning Cipher Pol

## 📖 À propos

**Cipher Pol** est une plateforme d'apprentissage en ligne moderne et complète, conçue pour offrir une expérience éducative riche et interactive. La plateforme utilise une **architecture polyglotte** (multi-bases de données) pour optimiser les performances et la flexibilité, en exploitant les forces de chaque technologie.

### 🎯 Objectif

Cette application permet aux **étudiants** de suivre des cours en ligne, passer des examens, suivre leur progression et obtenir des certificats. Les **enseignants** peuvent créer et gérer des cours, créer des examens, corriger les copies et suivre les statistiques de leurs cours. Les **administrateurs** ont un contrôle complet sur la plateforme.

### 🏆 Points forts

- ✅ **Architecture polyglotte** : PostgreSQL, MongoDB, Neo4j et Redis travaillent ensemble
- ✅ **Temps réel** : Messagerie instantanée et notifications en direct
- ✅ **Système de recommandations intelligent** : Basé sur les relations entre cours et étudiants
- ✅ **Génération automatique de certificats** : Certificats PDF générés automatiquement à la complétion d'un cours
- ✅ **Interface moderne et responsive** : Design élégant avec Tailwind CSS
- ✅ **Sécurité renforcée** : Authentification JWT, validation des données, protection CSRF

## ✨ Fonctionnalités principales

### 👨‍🎓 Pour les Étudiants
- 📚 **Parcourir et s'inscrire aux cours** : Catalogue complet avec recherche et filtres
- 📖 **Apprendre à son rythme** : Modules, leçons, matériaux (vidéos, PDFs)
- 📝 **Passer des examens** : Examens en ligne avec notation automatique
- 📊 **Suivre sa progression** : Dashboard personnalisé avec statistiques détaillées
- 🏆 **Obtenir des certificats** : Certificats PDF générés automatiquement
- 💬 **Communiquer** : Messagerie temps réel avec enseignants et autres étudiants
- 🗣️ **Participer au forum** : Discussions et échanges sur les cours
- 🎯 **Recommandations personnalisées** : Suggestions de cours basées sur vos intérêts

### 👨‍🏫 Pour les Enseignants
- ➕ **Créer et gérer des cours** : Interface complète de création de cours
- 📝 **Créer des examens** : Questions à choix multiples, vrai/faux, questions ouvertes
- ✅ **Corriger les copies** : Interface de correction avec feedback
- 📊 **Analytics avancés** : Statistiques détaillées sur les performances des étudiants
- 💬 **Communiquer avec les étudiants** : Messagerie et forum
- 📈 **Suivre les inscriptions** : Gestion des étudiants inscrits à vos cours

### 👑 Pour les Administrateurs
- 👥 **Gestion des utilisateurs** : CRUD complet sur tous les utilisateurs
- 📊 **Vue d'ensemble** : Dashboard avec statistiques globales
- 🔧 **Configuration** : Gestion complète de la plateforme

## 🏗️ Architecture Technique

### Stack Technologique

**Frontend**
- ⚛️ **React 18** : Bibliothèque UI moderne
- ⚡ **Vite** : Build tool ultra-rapide
- 🎨 **Tailwind CSS** : Framework CSS utility-first
- 🔄 **React Query** : Gestion d'état serveur et cache
- 🛣️ **React Router** : Navigation SPA

**Backend**
- 🟢 **Node.js** : Runtime JavaScript
- 🚀 **Express.js** : Framework web minimaliste
- 🔐 **JWT** : Authentification sécurisée
- 📝 **Joi** : Validation des données
- 🛡️ **Helmet** : Sécurité HTTP

**Bases de données (Architecture Polyglotte)**
- 🐘 **PostgreSQL** : Données relationnelles critiques
  - Utilisateurs, étudiants, enseignants
  - Inscriptions, notes, paiements
  - Transactions ACID garanties
  
- 🍃 **MongoDB** : Documents flexibles
  - Cours avec modules et leçons
  - Examens et questions
  - Messages et notifications
  - Forum et discussions
  
- 🔗 **Neo4j** : Base de données graphe
  - Relations entre étudiants et cours
  - Système de recommandations intelligent
  - Analyse des parcours d'apprentissage
  
- ⚡ **Redis** : Cache et sessions
  - Mise en cache des requêtes fréquentes
  - Gestion des sessions utilisateur
  - Performance optimisée

**Services additionnels**
- 🔄 **Socket.io** : Communication temps réel
- 📧 **Nodemailer** : Envoi d'emails
- 📄 **PDFKit** : Génération de certificats PDF
- 📊 **ExcelJS** : Export de rapports

## 🚀 Guide de Démarrage Complet

### 📋 Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- **Node.js** (version 16 ou supérieure) - [Télécharger](https://nodejs.org/)
- **Docker Desktop** - [Télécharger](https://www.docker.com/products/docker-desktop/)
- **Git** - [Télécharger](https://git-scm.com/)
- **npm** (inclus avec Node.js) ou **yarn**

### 🔧 Installation étape par étape

#### Étape 1 : Cloner le projet (si nécessaire)

```bash
git clone <url-du-repo>
cd E-Learning
```

#### Étape 2 : Démarrer les services Docker

Cette commande démarre toutes les bases de données nécessaires (PostgreSQL, MongoDB, Neo4j, Redis) :

```bash
docker-compose up -d
```

**Vérification** : Attendez quelques secondes, puis vérifiez que tous les conteneurs sont en cours d'exécution :

```bash
docker-compose ps
```

Vous devriez voir 5 conteneurs actifs :
- `cipher_pol_postgres` (PostgreSQL)
- `cipher_pol_mongodb` (MongoDB)
- `cipher_pol_neo4j` (Neo4j)
- `cipher_pol_redis` (Redis)
- `cipher_pol_pgadmin` (pgAdmin - interface PostgreSQL)

#### Étape 3 : Installer les dépendances et démarrer le backend

```bash
cd backend
npm install
npm run dev
```

**✨ C'est tout !** Le script `npm run dev` fait automatiquement :
- ✅ Vérification de l'état des bases de données
- ✅ Initialisation automatique si nécessaire (création des tables, collections, structures)
- ✅ Démarrage du serveur backend

Le backend démarre sur **http://localhost:5000**

**Note** : La première fois, l'initialisation peut prendre quelques secondes. Les fois suivantes, le serveur démarre directement.

Vous devriez voir :
```
✅ Serveur démarré sur le port 5000
✅ PostgreSQL connecté
✅ MongoDB connecté
✅ Neo4j connecté
✅ Redis connecté
```

#### Étape 7 : Installer les dépendances du frontend

Ouvrez un **nouveau terminal** et :

```bash
cd frontend
npm install
```

#### Étape 8 : Démarrer le frontend

```bash
npm run dev
```

Le frontend démarre sur **http://localhost:3000**

### 🌐 URLs et Accès

Une fois tout démarré, vous pouvez accéder à :

| Service | URL | Description |
|---------|-----|-------------|
| **Application** | http://localhost:3000 | Interface principale |
| **API Backend** | http://localhost:5000/api | Endpoints REST |
| **Documentation API** | http://localhost:5000/api-docs | Swagger UI |
| **Health Check** | http://localhost:5000/health | État des services |
| **pgAdmin** | http://localhost:5050 | Interface PostgreSQL |
| **Neo4j Browser** | http://localhost:7474 | Interface Neo4j |

### 🔐 Première Utilisation

L'application démarre avec des **bases de données vides**. Pour commencer :

1. **Créer un compte** : Allez sur http://localhost:3000/register
2. **Créer votre premier compte** (étudiant, enseignant ou administrateur)
3. **Se connecter** avec vos identifiants

**Note** : Le premier compte créé peut être un administrateur. Vous pourrez ensuite créer d'autres comptes via l'interface d'administration.

### ⚠️ Dépannage

**Problème : Les conteneurs Docker ne démarrent pas**
```bash
# Vérifier les logs
docker-compose logs

# Redémarrer les conteneurs
docker-compose restart
```

**Problème : Erreur de connexion aux bases de données**
- Vérifiez que Docker Desktop est en cours d'exécution
- Vérifiez que les ports 5432, 27017, 7474, 7687, 6379 ne sont pas utilisés par d'autres applications
- Attendez quelques secondes après `docker-compose up -d` pour que les bases démarrent

**Problème : Erreur "Cannot find module"**
```bash
# Supprimer node_modules et réinstaller
rm -rf node_modules package-lock.json
npm install
```

**Problème : L'initialisation automatique échoue**
Si `npm run dev` ne peut pas initialiser automatiquement, vous pouvez le faire manuellement :
```bash
npm run init-all    # Initialiser les bases de données
npm run dev         # Redémarrer
```

**Note** : Normalement, `npm run dev` fait tout automatiquement. Vous n'avez pas besoin d'exécuter `init-all` manuellement.

## 📖 Documentation

- **Architecture technique** : Voir [docs/Architecture.md](./docs/Architecture.md) - Détails sur l'architecture polyglotte
- **Contexte du projet** : Voir [docs/CONTEXT.md](./docs/CONTEXT.md) - Informations sur le projet et l'équipe

## 🛠️ Commandes Utiles

### Backend (dans `backend/`)

```bash
# Développement
npm run dev              # Démarrer en mode développement (init automatique)
npm run dev:watch        # Démarrer avec nodemon (sans auto-init)
npm start                # Démarrer en mode production

# Bases de données (optionnel - fait automatiquement par npm run dev)
npm run init-all         # Initialiser manuellement toutes les bases de données

# Tests
npm test                 # Lancer tous les tests
npm run test:watch       # Tests en mode watch
npm run test:unit        # Tests unitaires uniquement
npm run test:integration # Tests d'intégration uniquement

# Utilitaires
npm run verify-presentation  # Vérifier que tout est prêt pour une présentation
npm run clear-data          # Supprimer toutes les données de test
```

### Frontend (dans `frontend/`)

```bash
npm run dev          # Démarrer le serveur de développement
npm run build        # Build pour la production
npm run preview      # Prévisualiser le build de production
```

### Docker

```bash
# Gestion des conteneurs
docker-compose up -d          # Démarrer tous les services en arrière-plan
docker-compose down           # Arrêter et supprimer les conteneurs
docker-compose restart        # Redémarrer les conteneurs
docker-compose ps             # Voir le statut des conteneurs

# Logs
docker-compose logs -f        # Voir les logs en temps réel
docker-compose logs postgres  # Logs de PostgreSQL uniquement
docker-compose logs mongodb   # Logs de MongoDB uniquement

# Accès aux bases de données
docker exec -it cipher_pol_postgres psql -U admin -d cipher_pol    # Accéder à PostgreSQL
docker exec -it cipher_pol_mongodb mongosh -u admin -p cipher_pol_2025 --authenticationDatabase admin cipher_pol  # Accéder à MongoDB
docker exec -it cipher_pol_neo4j cypher-shell -u neo4j -p cipher_pol_2025  # Accéder à Neo4j
docker exec -it cipher_pol_redis redis-cli -a cipher_pol_2025     # Accéder à Redis
```

## 📁 Structure du Projet

```
E-Learning/
├── backend/                    # API Node.js/Express
│   ├── src/
│   │   ├── config/            # Configuration (DB, Redis, etc.)
│   │   ├── controllers/       # Contrôleurs (logique métier)
│   │   ├── models/            # Modèles de données
│   │   │   ├── postgres/      # Modèles PostgreSQL
│   │   │   └── *.js           # Modèles MongoDB (Mongoose)
│   │   ├── routes/            # Routes API
│   │   ├── services/          # Services métier
│   │   ├── middleware/        # Middlewares (auth, validation, etc.)
│   │   ├── events/            # Event handlers
│   │   ├── socket/            # Configuration Socket.io
│   │   ├── scripts/           # Scripts utilitaires
│   │   ├── seeders/           # Générateurs de données de test
│   │   └── utils/             # Fonctions utilitaires
│   ├── uploads/               # Fichiers uploadés
│   └── server.js              # Point d'entrée
│
├── frontend/                  # Application React
│   ├── src/
│   │   ├── components/        # Composants réutilisables
│   │   ├── pages/             # Pages de l'application
│   │   ├── services/          # Services API (axios)
│   │   ├── contexts/          # Contextes React (Auth, etc.)
│   │   ├── hooks/             # Hooks personnalisés
│   │   └── App.jsx            # Composant principal
│   ├── public/                # Fichiers statiques
│   └── vite.config.js         # Configuration Vite
│
├── docs/                      # Documentation
│   ├── Architecture.md        # Architecture technique détaillée
│   └── CONTEXT.md             # Contexte et informations du projet
│
├── docker/                    # Configuration Docker
│   └── pgadmin/               # Configuration pgAdmin
│
└── docker-compose.yml         # Configuration Docker Compose
```

## 🧪 Tests

Le projet inclut une suite de tests pour garantir la qualité du code :

```bash
cd backend
npm test                 # Lancer tous les tests
npm run test:watch       # Mode watch (re-exécution automatique)
npm run test:unit        # Tests unitaires uniquement
npm run test:integration # Tests d'intégration uniquement
```

## 📝 Documentation API

La documentation interactive de l'API est disponible via **Swagger UI** :

🌐 **http://localhost:5000/api-docs**

Vous pouvez :
- Explorer tous les endpoints disponibles
- Tester les requêtes directement depuis l'interface
- Voir les schémas de données et les validations

## 🔧 Configuration

### Variables d'environnement

Le projet utilise des variables d'environnement pour la configuration. Les valeurs par défaut sont configurées pour fonctionner avec Docker Compose.

**Backend** : Créez un fichier `.env` dans `backend/` si nécessaire (les valeurs par défaut fonctionnent avec Docker).

**Principales variables** :
- `PORT` : Port du serveur backend (défaut: 5000)
- `JWT_SECRET` : Clé secrète pour les tokens JWT
- `DB_*` : Configuration des bases de données (déjà configuré dans docker-compose.yml)

### Accès aux bases de données

Toutes les bases de données sont accessibles via Docker :

- **PostgreSQL** : `localhost:5432`
  - Utilisateur : `admin`
  - Mot de passe : `cipher_pol_2025`
  - Base : `cipher_pol`
  - Interface : http://localhost:5050 (pgAdmin)

- **MongoDB** : `localhost:27017`
  - Utilisateur : `admin`
  - Mot de passe : `cipher_pol_2025`
  - Base : `cipher_pol`

- **Neo4j** : `localhost:7474` (HTTP), `localhost:7687` (Bolt)
  - Utilisateur : `neo4j`
  - Mot de passe : `cipher_pol_2025`
  - Interface : http://localhost:7474

- **Redis** : `localhost:6379`
  - Mot de passe : `cipher_pol_2025`

## 🚨 Problèmes Courants

### Le backend ne démarre pas
- Vérifiez que Docker est en cours d'exécution
- Vérifiez que tous les conteneurs sont actifs : `docker-compose ps`
- Vérifiez les logs : `docker-compose logs`

### Erreur "Port already in use"
- Arrêtez les autres applications utilisant les ports 3000, 5000, 5432, 27017, 7474, 6379
- Ou modifiez les ports dans `docker-compose.yml`

### Les données ne s'affichent pas
- L'application démarre avec des bases de données vides
- Créez des comptes via l'interface d'inscription (http://localhost:3000/register)
- Créez des cours, examens, etc. via l'interface selon votre rôle

## 📄 Licence

Ce projet est un projet éducatif développé dans le cadre d'un projet universitaire.

## 👥 Équipe

**Cipher Pol Team**
- Développement Backend & Bases de données
- Développement Frontend & Intégration

## 📚 Ressources

- [Documentation React](https://react.dev/)
- [Documentation Express](https://expressjs.com/)
- [Documentation MongoDB](https://www.mongodb.com/docs/)
- [Documentation PostgreSQL](https://www.postgresql.org/docs/)
- [Documentation Neo4j](https://neo4j.com/docs/)

---

**Prêt à commencer ?** Suivez le [Guide de Démarrage](#-guide-de-démarrage-complet) ci-dessus ! 🚀


