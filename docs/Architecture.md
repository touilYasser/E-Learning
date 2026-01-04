# Architecture Polyglotte - Système de Gestion d'Apprentissage

## 🎯 Principe de Base : "Right Tool for the Right Job"

Chaque base de données gère ce qu'elle fait de mieux, interconnectées via une couche applicative.

---

## 📊 Répartition des Données

### 🐘 **PostgreSQL** - Base de Données Relationnelle

**Responsabilité** : Données transactionnelles, intégrité référentielle forte, données critiques

#### Tables hébergées :
- ✅ **Utilisateur** (table centrale de référence)
- ✅ **Etudiant, Enseignant, Admin** (données identitaires)
- ✅ **Note** (données transactionnelles critiques)
- ✅ **Paiement** (transactions financières - ACID obligatoire)
- ✅ **Inscription** (relation Etudiant-Cours avec contraintes)

#### Justification :
- 💰 **Paiements** : Nécessitent ACID complet (Atomicité, Cohérence, Isolation, Durabilité)
- 📊 **Notes** : Agrégations SQL efficaces, rapports statistiques
- 👤 **Utilisateurs** : Source unique de vérité pour l'authentification
- ⚖️ **Contraintes d'intégrité** : Clés étrangères, validations strictes

#### Exemples de requêtes :
```sql
-- Relevé de notes d'un étudiant
SELECT e.titre, n.score, n.date 
FROM Note n
JOIN Examen e ON n.idExamen = e.id
WHERE n.idEtudiant = 1
ORDER BY n.date DESC;

-- Rapport financier
SELECT MONTH(date) as mois, SUM(montant) as total
FROM Paiement
WHERE YEAR(date) = 2024
GROUP BY MONTH(date);
```

---

### 🍃 **MongoDB** - Base de Données Documentaire

**Responsabilité** : Contenu riche, structure flexible, lecture intensive

#### Collections hébergées :
- ✅ **Cours** (avec supports embarqués)
  ```json
  {
    "_id": "COURS001",
    "titre": "Bases de Données Avancées",
    "description": "...",
    "enseignantId": "ENS001",
    "supports": [
      {"nom": "chapitre1.pdf", "url": "..."},
      {"nom": "slides.pptx", "url": "..."}
    ],
    "statistiques": {
      "nbEtudiants": 45,
      "tauxReussite": 78.5
    }
  }
  ```

- ✅ **Examen** (avec questions et réponses embarquées)
  ```json
  {
    "_id": "EXAM001",
    "coursId": "COURS001",
    "titre": "Examen Final",
    "type": "QCM",
    "duree": 120,
    "questions": [
      {
        "_id": "Q001",
        "texte": "Qu'est-ce qu'un document ?",
        "type": "choix_multiple",
        "reponses": [
          {"texte": "Structure JSON", "correcte": true},
          {"texte": "Table SQL", "correcte": false}
        ]
      }
    ]
  }
  ```

- ✅ **Forum** (avec messages embarqués)
- ✅ **Session Examen** (réponses d'un étudiant à un examen)

#### Justification :
- 📄 **Structure flexible** : Cours peuvent avoir différents types de supports
- 🚀 **Performance lecture** : Tout le contenu d'un examen en 1 requête
- 📦 **Documents complets** : Pas de JOINs nécessaires pour afficher un cours
- 🔄 **Évolution facile** : Ajout de nouveaux champs sans migration

---

### 🕸️ **Neo4j** - Base de Données Graphe

**Responsabilité** : Relations complexes, recommandations, parcours, réseau social

#### Nœuds et Relations :
```cypher
// Nœuds (références aux données PostgreSQL/MongoDB)
(:Etudiant {id: "ETU001", nom: "Martin"})
(:Enseignant {id: "ENS001", nom: "Dupont"})
(:Cours {id: "COURS001", titre: "BD Avancées"})
(:Competence {id: "COMP001", nom: "Modélisation"})

// Relations
(:Etudiant)-[:INSCRIT_A {progression: 65}]->(:Cours)
(:Etudiant)-[:A_VALIDE {note: 15.5}]->(:Cours)
(:Cours)-[:PREREQUIS_DE]->(:Cours)
(:Cours)-[:RECOMMANDE_APRES {score: 0.9}]->(:Cours)
(:Etudiant)-[:ETUDIE_AVEC {affinite: 0.85}]->(:Etudiant)
(:Cours)-[:DEVELOPPE]->(:Competence)
(:Etudiant)-[:POSSEDE {niveau: "expert"}]->(:Competence)
```

#### Justification :
- 🎯 **Recommandations** : "Étudiants qui ont suivi X ont aussi suivi Y"
- 🛤️ **Parcours d'apprentissage** : Chaînes de prérequis
- 👥 **Réseau social** : Qui étudie avec qui, collaborations
- ⚡ **Performance traversées** : 100x plus rapide que SQL pour relations profondes

#### Cas d'usage :
```cypher
// Recommandation intelligente
MATCH (s:Etudiant {id: "ETU001"})-[:A_VALIDE]->(c1:Cours)
MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
RETURN c2.titre, c2.id
ORDER BY c2.niveau
LIMIT 5
```

---

## 🏗️ Architecture Technique Détaillée

```
┌─────────────────────────────────────────────────────────────┐
│                    COUCHE APPLICATION                        │
│                   (Node.js / Spring Boot)                    │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Auth API   │  │  Course API  │  │   Social API │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  PostgreSQL  │  │   MongoDB    │  │    Neo4j     │
│              │  │              │  │              │
│ • Utilisateur│  │ • Cours      │  │ • Relations  │
│ • Etudiant   │  │ • Examen     │  │ • Parcours   │
│ • Note       │  │ • Question   │  │ • Réseau     │
│ • Paiement   │  │ • Forum      │  │ • Recommand. │
│ • Inscription│  │ • Support    │  │ • Compétence │
└──────────────┘  └──────────────┘  └──────────────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                           ▼
                  ┌──────────────┐
                  │  Redis Cache │
                  │              │
                  │ • Sessions   │
                  │ • Temp Data  │
                  └──────────────┘
```

---

## 🔄 Flux de Données et Synchronisation

### 1. **Création d'un Utilisateur** (Write)
```
Client → API
  ↓
1. PostgreSQL: INSERT Utilisateur, Etudiant (données identitaires)
  ↓
2. Neo4j: CREATE (:Etudiant {id: "ETU001", nom: "..."})
  ↓
3. Confirmation au Client
```

### 2. **Création d'un Cours** (Write)
```
Client → API
  ↓
1. MongoDB: INSERT Cours (document complet)
  ↓
2. Neo4j: CREATE (:Cours {id: "COURS001", titre: "..."})
  ↓
3. PostgreSQL: (Optionnel) Inscription initiale
  ↓
4. Confirmation au Client
```

### 3. **Inscription à un Cours** (Write)
```
Client → API
  ↓
1. PostgreSQL: INSERT Inscription (transaction ACID)
  ↓
2. Neo4j: CREATE (etudiant)-[:INSCRIT_A {date: ...}]->(cours)
  ↓
3. MongoDB: UPDATE Cours statistiques (nbEtudiants++)
  ↓
4. Redis: Invalidate cache "cours:COURS001:etudiants"
  ↓
5. Confirmation au Client
```

### 4. **Passage d'un Examen** (Read + Write)
```
Client → API "Charger examen"
  ↓
1. MongoDB: FIND Examen (avec toutes les questions)
  ↓
2. Client passe l'examen
  ↓
3. Client soumet les réponses
  ↓
4. PostgreSQL: INSERT Note (transaction critique)
  ↓
5. MongoDB: UPDATE statistiques examen
  ↓
6. Neo4j: CREATE (etudiant)-[:A_VALIDE {note: 15.5}]->(cours)
```

### 5. **Recommandations de Cours** (Read)
```
Client → API "Recommandations pour ETU001"
  ↓
1. Redis: CHECK cache "recommendations:ETU001"
  ├─ Si trouvé → Retour immédiat
  └─ Si absent ↓
2. Neo4j: MATCH traversée graphe (parcours, similarité)
  ↓
3. MongoDB: FIND détails des cours recommandés
  ↓
4. Redis: SET cache (TTL 1h)
  ↓
5. Retour au Client
```

### 6. **Tableau de Bord Étudiant** (Read complexe)
```
Client → API "Dashboard ETU001"
  ↓
┌─────────────────────────────────────────┐
│ Requêtes Parallèles (Promise.all)      │
├─────────────────────────────────────────┤
│ 1. PostgreSQL:                          │
│    - Profil étudiant                    │
│    - Dernières notes                    │
│    - Paiements en attente               │
│                                         │
│ 2. MongoDB:                             │
│    - Cours inscrits (avec progression)  │
│    - Prochains examens                  │
│                                         │
│ 3. Neo4j:                               │
│    - Recommandations personnalisées     │
│    - Compétences à acquérir             │
│    - Réseau d'étudiants                 │
└─────────────────────────────────────────┘
  ↓
Agrégation des résultats
  ↓
Retour au Client (JSON unifié)
```

---

## 🔐 Stratégie de Synchronisation

### Pattern : Event-Driven Architecture

```javascript
// Service de synchronisation (Message Queue - RabbitMQ/Kafka)

// Événement: Étudiant valide un cours
eventBus.emit('course.validated', {
  studentId: 'ETU001',
  courseId: 'COURS001',
  grade: 15.5,
  date: '2024-03-15'
});

// Handlers asynchrones
on('course.validated', async (data) => {
  // 1. PostgreSQL: Enregistrer la note
  await postgres.query(
    'INSERT INTO Note (idEtudiant, idCours, score, date) VALUES (?, ?, ?, ?)',
    [data.studentId, data.courseId, data.grade, data.date]
  );
  
  // 2. Neo4j: Créer la relation A_VALIDE
  await neo4j.run(`
    MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
    CREATE (s)-[:A_VALIDE {note: $grade, date: $date}]->(c)
  `, data);
  
  // 3. MongoDB: Mettre à jour les statistiques
  await mongodb.collection('cours').updateOne(
    { _id: data.courseId },
    { 
      $inc: { 'statistiques.nbValidations': 1 },
      $push: { 'dernieresNotes': data.grade }
    }
  );
  
  // 4. Redis: Invalider les caches concernés
  await redis.del(`student:${data.studentId}:dashboard`);
  await redis.del(`course:${data.courseId}:stats`);
});
```

---

## 📋 Matrice de Responsabilités

| **Fonctionnalité** | **PostgreSQL** | **MongoDB** | **Neo4j** | **Redis** |
|-------------------|----------------|-------------|-----------|-----------|
| **Authentification** | ✅ Source | - | - | ✅ Session |
| **Profil utilisateur** | ✅ Données | - | ✅ Relations | ✅ Cache |
| **Création cours** | - | ✅ Stockage | ✅ Nœud | - |
| **Affichage cours** | - | ✅ Contenu | - | ✅ Cache |
| **Inscription** | ✅ Transaction | ✅ Stats | ✅ Relation | - |
| **Passage examen** | - | ✅ Questions | - | ✅ Temp |
| **Enregistrement note** | ✅ Stockage | ✅ Stats | ✅ Validation | - |
| **Recommandations** | - | ✅ Détails | ✅ Calcul | ✅ Cache |
| **Parcours apprentissage** | - | - | ✅ Graphe | ✅ Cache |
| **Réseau social** | - | ✅ Messages | ✅ Relations | - |
| **Paiements** | ✅ ACID | - | - | - |
| **Statistiques** | ✅ Agrégation | ✅ Métriques | ✅ Analyse | ✅ Cache |
| **Forum** | - | ✅ Messages | ✅ Fils | - |

---

## 🛠️ Implémentation - Couche de Service

### Service Unifié (Node.js/TypeScript)

```typescript
// services/CourseService.ts
class CourseService {
  constructor(
    private postgres: PostgresClient,
    private mongo: MongoClient,
    private neo4j: Neo4jDriver,
    private redis: RedisClient
  ) {}

  async enrollStudent(studentId: string, courseId: string) {
    // 1. Vérifier la disponibilité (PostgreSQL)
    const student = await this.postgres.query(
      'SELECT * FROM Etudiant WHERE id = ?', [studentId]
    );
    
    if (!student) throw new Error('Student not found');

    // 2. Transaction PostgreSQL (intégrité)
    await this.postgres.transaction(async (tx) => {
      await tx.query(
        'INSERT INTO Inscription (idEtudiant, idCours, dateInscription) VALUES (?, ?, NOW())',
        [studentId, courseId]
      );
    });

    // 3. Créer la relation Neo4j (asynchrone)
    await this.neo4j.run(`
      MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
      CREATE (s)-[:INSCRIT_A {
        dateInscription: datetime(),
        progression: 0,
        statut: 'actif'
      }]->(c)
    `, { studentId, courseId });

    // 4. Mettre à jour les stats MongoDB (asynchrone)
    await this.mongo.collection('cours').updateOne(
      { _id: courseId },
      { 
        $inc: { 'statistiques.nbEtudiants': 1 },
        $addToSet: { 'etudiantsInscrits': studentId }
      }
    );

    // 5. Invalider les caches
    await this.redis.del(`student:${studentId}:courses`);
    await this.redis.del(`course:${courseId}:students`);

    return { success: true, message: 'Enrollment successful' };
  }

  async getCourseRecommendations(studentId: string, limit: number = 5) {
    // 1. Vérifier le cache
    const cached = await this.redis.get(`recommendations:${studentId}`);
    if (cached) return JSON.parse(cached);

    // 2. Obtenir recommandations depuis Neo4j
    const result = await this.neo4j.run(`
      MATCH (s:Etudiant {id: $studentId})-[:A_VALIDE]->(c1:Cours)
      MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
      WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
      RETURN c2.id AS courseId, COUNT(*) AS score
      ORDER BY score DESC
      LIMIT $limit
    `, { studentId, limit });

    const courseIds = result.records.map(r => r.get('courseId'));

    // 3. Récupérer les détails depuis MongoDB
    const courses = await this.mongo.collection('cours').find({
      _id: { $in: courseIds }
    }).toArray();

    // 4. Mettre en cache (1 heure)
    await this.redis.setex(
      `recommendations:${studentId}`,
      3600,
      JSON.stringify(courses)
    );

    return courses;
  }

  async getStudentDashboard(studentId: string) {
    // Requêtes parallèles pour optimiser les performances
    const [profile, grades, courses, recommendations, network] = await Promise.all([
      // PostgreSQL: Profil et notes
      this.postgres.query(`
        SELECT u.*, e.matricule, e.filiere
        FROM Utilisateur u
        JOIN Etudiant e ON u.id = e.id
        WHERE u.id = ?
      `, [studentId]),

      // PostgreSQL: Dernières notes
      this.postgres.query(`
        SELECT c.titre, n.score, n.date
        FROM Note n
        JOIN Examen ex ON n.idExamen = ex.id
        JOIN Cours c ON ex.idCours = c.id
        WHERE n.idEtudiant = ?
        ORDER BY n.date DESC
        LIMIT 5
      `, [studentId]),

      // MongoDB: Cours en cours
      this.mongo.collection('cours').aggregate([
        {
          $lookup: {
            from: 'inscriptions',
            localField: '_id',
            foreignField: 'coursId',
            as: 'inscription'
          }
        },
        { $match: { 'inscription.etudiantId': studentId } }
      ]).toArray(),

      // Neo4j: Recommandations
      this.getCourseRecommendations(studentId, 3),

      // Neo4j: Réseau d'étudiants
      this.neo4j.run(`
        MATCH (s:Etudiant {id: $studentId})-[:ETUDIE_AVEC]-(peer:Etudiant)
        RETURN peer.id, peer.nom, peer.prenom
        LIMIT 5
      `, { studentId })
    ]);

    return {
      profile: profile[0],
      recentGrades: grades,
      activeCourses: courses,
      recommendations,
      studyPartners: network.records.map(r => ({
        id: r.get('peer.id'),
        name: `${r.get('peer.prenom')} ${r.get('peer.nom')}`
      }))
    };
  }
}
```

---

## ⚡ Optimisations et Bonnes Pratiques

### 1. **Caching Strategy (Redis)**
```javascript
// Cache intelligent avec TTL adaptatif
const cacheStrategies = {
  // Données statiques: long TTL
  'course:details': 3600 * 24,        // 24h
  
  // Données semi-dynamiques: medium TTL
  'recommendations': 3600,             // 1h
  'student:dashboard': 300,            // 5min
  
  // Données dynamiques: court TTL
  'course:students:count': 60,         // 1min
  'exam:active:session': 30            // 30s
};
```

### 2. **Read Replicas**
```
PostgreSQL Master (Write)
    ↓
PostgreSQL Replica 1 (Read - Rapports)
PostgreSQL Replica 2 (Read - API publique)

MongoDB Primary (Write)
    ↓
MongoDB Secondary 1 (Read - Analytics)
MongoDB Secondary 2 (Read - API)
```

### 3. **Consistency Model**

| **Opération** | **Consistency Level** |
|---------------|-----------------------|
| Paiement | Strong (ACID) |
| Note | Strong (Transaction) |
| Inscription | Eventual (Event-driven) |
| Statistiques | Eventual |
| Recommandations | Eventual |
| Cache | Weak (peut être stale) |

---

## 🔍 Monitoring et Observabilité

```javascript
// Métriques à surveiller
const metrics = {
  postgres: {
    connectionPool: 'active_connections',
    queryTime: 'avg_query_duration',
    deadlocks: 'deadlock_count'
  },
  
  mongodb: {
    operations: 'ops_per_second',
    documentSize: 'avg_document_size',
    indexUsage: 'index_hit_ratio'
  },
  
  neo4j: {
    traversals: 'graph_traversal_time',
    cacheHits: 'page_cache_hits',
    relationships: 'active_relationship_count'
  },
  
  redis: {
    hitRate: 'cache_hit_ratio',
    evictions: 'evicted_keys',
    memory: 'used_memory'
  }
};
```

---

## ✅ Avantages de cette Architecture

1. **Performance optimale** : Chaque DB fait ce qu'elle fait de mieux
2. **Scalabilité** : Scale indépendamment chaque composant
3. **Flexibilité** : Ajout/modification de features sans impacter tout le système
4. **Résilience** : Panne d'une DB n'affecte pas tout le système
5. **Coût optimisé** : Ressources allouées selon les besoins réels

## ⚠️ Défis et Solutions

| **Défi** | **Solution** |
|----------|-------------|
| Synchronisation complexe | Event-driven architecture + Message queue |
| Consistency entre DBs | Eventual consistency + compensation transactions |
| Complexité du code | Abstraction via services + pattern Repository |
| Debugging difficile | Logging distribué (ELK Stack) + tracing (Jaeger) |
| Coût infrastructure | Conteneurisation (Docker/K8s) + monitoring actif |