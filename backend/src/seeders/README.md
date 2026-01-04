# Seeders - Génération de données de test

Ce dossier contient les scripts de seeding pour générer automatiquement des données de test dans toutes les bases de données.

## 📋 Structure

- `index.js` - Script principal qui orchestre tous les seeders
- `seedPostgres.js` - Génère les données PostgreSQL (utilisateurs, étudiants, enseignants, inscriptions, notes, paiements)
- `seedMongo.js` - Génère les données MongoDB (cours, examens, messages, forum, notifications)
- `seedNeo4j.js` - Génère les relations Neo4j (FOLLOWS, ENROLLED_IN, RECOMMENDS)

## 🚀 Utilisation

### Lancer tous les seeders

```bash
npm run seed
# ou
npm run seed:all
```

### Ce qui sera créé

#### PostgreSQL
- **50 utilisateurs** (par défaut) avec répartition :
  - ~70% étudiants
  - ~25% enseignants
  - ~5% administrateurs
- **Étudiants** avec matricules, filières et niveaux
- **Enseignants** avec spécialisations
- **Inscriptions** : ~3 cours par étudiant en moyenne
- **Notes** : pour 60-80% des étudiants inscrits aux examens
- **Paiements** : pour 30% des étudiants sur les cours premium

#### MongoDB
- **~20 cours** avec :
  - Matériaux (vidéos, PDFs, documents)
  - Tags et catégories
  - Stats (inscriptions, notes moyennes)
- **Examens** : 1-3 par cours avec questions (QCM et essais)
- **Conversations et messages** : 30% des utilisateurs ont des conversations
- **Posts de forum** : 2-5 par cours avec réponses
- **Notifications** : 1-5 par utilisateur

#### Neo4j
- **Nœuds utilisateurs** avec leurs propriétés
- **Relations FOLLOWS** : 40% des étudiants suivent 1-3 enseignants
- **Relations ENROLLED_IN** : basées sur les inscriptions PostgreSQL
- **Relations RECOMMENDS** : recommandations de cours similaires

## 🔧 Configuration

Vous pouvez modifier les quantités dans les fichiers seeders :

### Modifier le nombre d'utilisateurs

Dans `seedPostgres.js` :
```javascript
const users = await seedUsers(50); // Changer 50 par le nombre souhaité
```

### Modifier le nombre de cours

Dans `seedMongo.js` :
```javascript
const courseCount = Math.min(courseNames.length, teachers.length * 2);
// Modifier cette ligne pour changer le nombre de cours
```

## 📝 Utilisateurs de test par défaut

Trois utilisateurs de test sont toujours créés :

1. **Admin**
   - Email: `admin@test.com`
   - Password: `Admin123!`
   - Rôle: `admin`

2. **Enseignant**
   - Email: `teacher@test.com`
   - Password: `Teacher123!`
   - Rôle: `teacher`

3. **Étudiant**
   - Email: `student@test.com`
   - Password: `Test123!`
   - Rôle: `student`

## ⚠️ Important

- Les seeders vérifient l'existence des données avant de les créer (pas de doublons)
- Les utilisateurs de test par défaut sont créés même s'ils existent déjà
- Les seeders peuvent être exécutés plusieurs fois sans problème
- Les données sont générées de manière aléatoire mais réaliste

## 🗑️ Supprimer les données

Pour supprimer toutes les données et recommencer :

1. **PostgreSQL** : Exécuter `npm run init-all` (supprime et recrée les tables)
2. **MongoDB** : Supprimer manuellement les collections ou utiliser MongoDB Compass
3. **Neo4j** : Supprimer tous les nœuds et relations via l'interface web ou Cypher

## 📊 Statistiques générées

Les seeders génèrent des données réalistes :
- **Notes** : entre 50% et 80% de réussite
- **Inscriptions** : 90% actives, 10% complétées
- **Cours** : 80% publiés, 20% en brouillon
- **Examens** : 70% publiés
- **Notifications** : 50% lues

## 🔄 Réexécution

Vous pouvez réexécuter les seeders à tout moment. Ils :
- Vérifient l'existence avant de créer
- Ignorent les doublons
- Ajoutent de nouvelles données si nécessaire


