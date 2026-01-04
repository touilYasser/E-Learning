# Context.md - Projet Cipher Pol (Architecture Polyglotte)

## 📋 Informations Projet

**Nom du projet** : Cipher Pol  
**Description** : Application web de gestion d'un système éducatif (e-learning)  
**Architecture** : Polyglotte (PostgreSQL + MongoDB + Neo4j + Redis)  
**Principe** : "Right Tool for the Right Job" - Chaque base de données gère ce qu'elle fait de mieux

**Équipe** :
- Yasser Touil (Backend & Base de données)
- Addaoui Yassir (Frontend & Intégration)

**Encadrement** : Mme Hasnaa Chaabi  
**Année universitaire** : 2025/2026

---

## 🎯 Objectifs du Projet

### Objectifs Fonctionnels
- Fournir une interface intuitive d'apprentissage en ligne
- Automatiser la gestion académique (cours, examens, notes)
- Permettre une communication fluide entre étudiants et enseignants
- Offrir un suivi individualisé de la progression de chaque étudiant
- Système de recommandations intelligent basé sur les relations entre cours et étudiants

### Objectifs Non Fonctionnels
- Garantir la sécurité des données et la confidentialité des accès
- Assurer une haute disponibilité et une évolutivité du système
- Concevoir une interface ergonomique et responsive
- Optimiser les performances grâce à une architecture polyglotte

---

## 🛠️ Stack Technologique

### Backend
```
Runtime & Framework:
├── Node.js v20 LTS
├── Express.js 4.x
├── pg (node-postgres) - Client PostgreSQL
├── Mongoose 8.x (ODM pour MongoDB)
├── neo4j-driver - Client Neo4j
├── redis - Client Redis
├── JWT (jsonwebtoken) - Authentification
├── bcrypt - Hashage mots de passe
├── Multer - Upload fichiers (PDF, vidéos)
├── Socket.io - Messagerie temps réel
├── Joi ou Zod - Validation données
├── express-rate-limit - Protection contre abus
├── Helmet.js - Sécurité headers HTTP
└── Bull ou RabbitMQ - Message Queue (Event-driven)
```

### Frontend
```
Framework & Libraries:
├── React 18
├── Redux Toolkit ou Zustand - State management
├── Tailwind CSS - Styling
├── shadcn/ui - Composants UI
├── React Hook Form - Gestion formulaires
├── Zod - Validation côté client
├── Axios ou React Query - Requêtes HTTP
├── React Router - Navigation
└── Socket.io-client - Communication temps réel
```

### Bases de Données (Architecture Polyglotte)
```
Databases:
├── PostgreSQL 15+ (Données transactionnelles, ACID)
│   ├── Utilisateurs (Authentification)
│   ├── Notes (Transactions critiques)
│   ├── Paiements (ACID obligatoire)
│   └── Inscriptions (Intégrité référentielle)
│
├── MongoDB 7.0+ (Contenu riche, documents flexibles)
│   ├── Cours (avec supports embarqués)
│   ├── Examens (avec questions embarquées)
│   ├── Forum (messages imbriqués)
│   └── Sessions d'examen (réponses)
│
├── Neo4j 5.x (Relations complexes, graphes)
│   ├── Relations étudiants-cours
│   ├── Parcours d'apprentissage
│   ├── Recommandations intelligentes
│   ├── Réseau social étudiant
│   └── Compétences et prérequis
│
└── Redis 7+ (Cache et sessions)
    ├── Sessions utilisateur
    ├── Cache des requêtes fréquentes
    ├── Données temporaires
    └── Rate limiting
```

### DevOps & Outils
```
Tools:
├── Docker & Docker Compose - Conteneurisation
├── Git & GitHub - Version control
├── VS Code - IDE
├── Figma - Design UI/UX
├── Draw.io - Diagrammes
├── Postman - Tests API
├── Jest - Tests unitaires
└── Discord/WhatsApp/Jira - Communication
```

---

## 📊 Architecture Base de Données Polyglotte

## 🐘 PostgreSQL - Données Transactionnelles & Critiques

### Table: `utilisateurs`
```sql
CREATE TABLE utilisateurs (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL, -- hashé avec bcrypt
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  avatar_url VARCHAR(500),
  phone VARCHAR(20),
  bio TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON utilisateurs(email);
CREATE INDEX idx_users_role ON utilisateurs(role);
```

### Table: `etudiants`
```sql
CREATE TABLE etudiants (
  id INTEGER PRIMARY KEY REFERENCES utilisateurs(id),
  matricule VARCHAR(50) UNIQUE NOT NULL,
  filiere VARCHAR(100),
  niveau VARCHAR(50),
  date_inscription DATE DEFAULT CURRENT_DATE
);

CREATE INDEX idx_etudiants_matricule ON etudiants(matricule);
```

### Table: `enseignants`
```sql
CREATE TABLE enseignants (
  id INTEGER PRIMARY KEY REFERENCES utilisateurs(id),
  teacher_id VARCHAR(50) UNIQUE NOT NULL,
  specialization VARCHAR(200),
  bio TEXT
);
```

### Table: `inscriptions`
```sql
CREATE TABLE inscriptions (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id),
  id_cours VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  statut VARCHAR(20) DEFAULT 'actif' CHECK (statut IN ('actif', 'suspendu', 'termine')),
  UNIQUE(id_etudiant, id_cours)
);

CREATE INDEX idx_inscriptions_etudiant ON inscriptions(id_etudiant);
CREATE INDEX idx_inscriptions_cours ON inscriptions(id_cours);
```

### Table: `notes`
```sql
CREATE TABLE notes (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id),
  id_examen VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  id_cours VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 20),
  max_score DECIMAL(5,2) DEFAULT 20,
  pourcentage DECIMAL(5,2),
  date_examen DATE NOT NULL,
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  commentaire TEXT
);

CREATE INDEX idx_notes_etudiant ON notes(id_etudiant);
CREATE INDEX idx_notes_cours ON notes(id_cours);
CREATE INDEX idx_notes_date ON notes(date_examen DESC);
```

### Table: `paiements`
```sql
CREATE TABLE paiements (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id),
  id_cours VARCHAR(100) NOT NULL,
  montant DECIMAL(10,2) NOT NULL,
  devise VARCHAR(3) DEFAULT 'MAD',
  methode_paiement VARCHAR(50), -- 'card', 'paypal', 'bank_transfer'
  transaction_id VARCHAR(255) UNIQUE,
  statut VARCHAR(20) NOT NULL CHECK (statut IN ('pending', 'completed', 'failed', 'refunded')),
  date_paiement TIMESTAMP,
  date_remboursement TIMESTAMP,
  metadata JSONB, -- Détails supplémentaires (derniers 4 chiffres carte, etc.)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_paiements_etudiant ON paiements(id_etudiant);
CREATE INDEX idx_paiements_transaction ON paiements(transaction_id);
CREATE INDEX idx_paiements_statut ON paiements(statut);
```

## 🍃 MongoDB - Contenu Riche & Documents Flexibles

### Collection: `courses`
```javascript
{
  _id: ObjectId,
  title: String,
  slug: String, // URL-friendly, unique
  description: String,
  teacherId: String, // Référence vers PostgreSQL (enseignants.id)
  
  // Catégorisation
  category: String, // "Programming", "Mathematics", etc.
  level: String, // "Beginner", "Intermediate", "Advanced"
  tags: [String],
  
  // Contenu premium
  isPremium: Boolean,
  price: Number,
  
  // Matériaux pédagogiques (documents imbriqués)
  materials: [{
    _id: ObjectId,
    type: String, // "pdf" | "video" | "document" | "link"
    title: String,
    description: String,
    url: String, // Chemin fichier ou URL externe
    fileSize: Number, // en bytes
    duration: Number, // pour vidéos (secondes)
    order: Number, // Ordre d'affichage
    uploadedAt: Date
  }],
  
  // Gestion étudiants (références vers PostgreSQL)
  enrolledStudents: [String], // IDs des étudiants depuis PostgreSQL
  maxStudents: Number,
  
  // Statistiques
  stats: {
    totalEnrollments: Number,
    nbValidations: Number, // Nombre de validations
    averageRating: Number,
    totalRatings: Number,
    tauxReussite: Number,
    dernieresNotes: [Number] // Pour calculer tendances
  },
  
  // Métadonnées
  isPublished: Boolean,
  publishedAt: Date,
  createdAt: Date,
  updatedAt: Date
}

// Index
db.courses.createIndex({ slug: 1 }, { unique: true })
db.courses.createIndex({ teacherId: 1 })
db.courses.createIndex({ category: 1, level: 1 })
db.courses.createIndex({ isPremium: 1 })
db.courses.createIndex({ isPublished: 1 })
```

### Collection: `exams` (Examen avec questions embarquées)
```javascript
{
  _id: ObjectId,
  courseId: ObjectId, // Référence vers courses (MongoDB)
  courseIdRef: String, // ID du cours pour référence croisée
  title: String,
  description: String,
  
  // Configuration examen
  duration: Number, // en minutes
  passingScore: Number, // Score minimum (0-100)
  attemptsAllowed: Number, // -1 pour illimité
  
  // Disponibilité
  startDate: Date,
  endDate: Date,
  isPublished: Boolean,
  
  // Questions imbriquées
  questions: [{
    _id: ObjectId,
    type: String, // "mcq" | "multiple" | "open" | "true_false"
    question: String,
    points: Number,
    order: Number,
    
    // Pour MCQ
    options: [{
      _id: ObjectId,
      text: String,
      isCorrect: Boolean // Pour auto-correction
    }],
    
    // Pour questions ouvertes
    sampleAnswer: String, // Réponse modèle
    keywords: [String], // Mots-clés pour aide correction
    
    // Métadonnées
    difficulty: String, // "easy" | "medium" | "hard"
    explanation: String // Explication après correction
  }],
  
  // Paramètres
  shuffleQuestions: Boolean,
  shuffleOptions: Boolean,
  showResults: Boolean, // Afficher résultats immédiatement
  
  // Statistiques
  stats: {
    totalSubmissions: Number,
    averageScore: Number,
    highestScore: Number,
    lowestScore: Number
  },
  
  // Métadonnées
  createdBy: String, // Référence vers PostgreSQL (enseignants.id)
  createdAt: Date,
  updatedAt: Date
}

// Index
db.exams.createIndex({ courseId: 1 })
db.exams.createIndex({ startDate: 1, endDate: 1 })
db.exams.createIndex({ isPublished: 1 })
```

### Collection: `submissions` (Session d'examen - Réponses étudiant)
```javascript
{
  _id: ObjectId,
  examId: ObjectId, // Référence vers exams (MongoDB)
  studentId: String, // Référence vers PostgreSQL (etudiants.id)
  
  // Réponses de l'étudiant
  answers: [{
    questionId: ObjectId,
    answer: String, // ou [String] pour choix multiples
    isCorrect: Boolean, // Auto-calculé pour MCQ
    pointsEarned: Number,
    feedback: String // Commentaire enseignant pour questions ouvertes
  }],
  
  // Scoring
  totalScore: Number, // 0-100
  maxScore: Number,
  percentage: Number,
  passed: Boolean,
  
  // Timing
  startedAt: Date,
  submittedAt: Date,
  timeSpent: Number, // en secondes
  
  // Correction
  status: String, // "pending" | "graded" | "in_review"
  gradedBy: String, // Référence vers PostgreSQL (enseignants.id)
  gradedAt: Date,
  
  // Métadonnées
  attemptNumber: Number,
  ipAddress: String, // Sécurité
  userAgent: String
}

// Index
db.submissions.createIndex({ examId: 1, studentId: 1 })
db.submissions.createIndex({ studentId: 1, submittedAt: -1 })
db.submissions.createIndex({ status: 1 })
```

### Collection: `forum_posts` (Messages de forum avec réponses imbriquées)

### Collection: `conversations` (Messagerie)
```javascript
{
  _id: ObjectId,
  type: String, // "direct" | "group"
  participants: [String], // Références vers PostgreSQL (utilisateurs.id)
  
  // Pour conversations de groupe
  groupName: String,
  groupAvatar: String,
  adminId: String, // Référence vers PostgreSQL
  
  // Dernier message (pour liste conversations)
  lastMessage: {
    content: String,
    senderId: String, // Référence vers PostgreSQL
    sentAt: Date
  },
  
  // Métadonnées
  createdAt: Date,
  updatedAt: Date
}

// Index
db.conversations.createIndex({ participants: 1 })
db.conversations.createIndex({ updatedAt: -1 })
```

### Collection: `messages`
```javascript
{
  _id: ObjectId,
  conversationId: ObjectId,
  senderId: String, // Référence vers PostgreSQL (utilisateurs.id)
  
  // Contenu
  content: String,
  type: String, // "text" | "file" | "image"
  attachments: [{
    name: String,
    url: String,
    type: String,
    size: Number
  }],
  
  // État
  readBy: [{
    userId: String, // Référence vers PostgreSQL
    readAt: Date
  }],
  
  // Réactions (optionnel)
  reactions: [{
    userId: String, // Référence vers PostgreSQL
    emoji: String,
    createdAt: Date
  }],
  
  // Métadonnées
  isEdited: Boolean,
  editedAt: Date,
  deletedAt: Date,
  createdAt: Date
}

// Index
db.messages.createIndex({ conversationId: 1, createdAt: -1 })
db.messages.createIndex({ senderId: 1 })
```

### Collection: `forum_posts` (Messages de forum avec réponses imbriquées)
```javascript
{
  _id: ObjectId,
  courseId: ObjectId, // Référence vers courses (MongoDB)
  authorId: String, // Référence vers PostgreSQL (utilisateurs.id)
  
  // Contenu
  title: String,
  content: String,
  tags: [String],
  
  // Interactions
  views: Number,
  likes: [String], // Liste des IDs utilisateurs (PostgreSQL)
  isPinned: Boolean,
  isClosed: Boolean,
  
  // Réponses (alternative: collection séparée)
  replies: [{
    _id: ObjectId,
    authorId: String, // Référence vers PostgreSQL
    content: String,
    likes: [String], // IDs utilisateurs (PostgreSQL)
    isAccepted: Boolean, // Réponse validée par l'enseignant
    createdAt: Date,
    updatedAt: Date
  }],
  
  // Métadonnées
  createdAt: Date,
  updatedAt: Date
}

// Index
db.forum_posts.createIndex({ courseId: 1, createdAt: -1 })
db.forum_posts.createIndex({ authorId: 1 })
db.forum_posts.createIndex({ tags: 1 })
```

---

## 📋 Matrice de Responsabilités

| **Fonctionnalité** | **PostgreSQL** | **MongoDB** | **Neo4j** | **Redis** |
|-------------------|----------------|-------------|-----------|-----------|
| **Authentification** | ✅ Source de vérité | - | - | ✅ Session |
| **Profil utilisateur** | ✅ Données identitaires | - | ✅ Relations sociales | ✅ Cache |
| **Création cours** | - | ✅ Contenu complet | ✅ Nœud graphe | - |
| **Affichage cours** | - | ✅ Document complet | - | ✅ Cache |
| **Inscription** | ✅ Transaction ACID | ✅ Stats | ✅ Relation graphe | - |
| **Passage examen** | - | ✅ Questions/réponses | - | ✅ Session temp |
| **Enregistrement note** | ✅ Stockage transactionnel | ✅ Stats | ✅ Relation validation | - |
| **Recommandations** | - | ✅ Détails cours | ✅ Calcul graphe | ✅ Cache |
| **Parcours apprentissage** | - | - | ✅ Graphe prérequis | ✅ Cache |
| **Réseau social** | - | ✅ Messages | ✅ Relations | - |
| **Paiements** | ✅ ACID complet | - | - | - |
| **Statistiques** | ✅ Agrégations SQL | ✅ Métriques documents | ✅ Analyse graphe | ✅ Cache |
| **Forum** | - | ✅ Messages/réponses | ✅ Fils discussion | - |

---

### Collection: `notifications` (Notifications utilisateur)
```javascript
{
  _id: ObjectId,
  userId: String, // Référence vers PostgreSQL (utilisateurs.id)
  
  // Contenu notification
  type: String, // "exam" | "grade" | "message" | "course" | "payment"
  title: String,
  message: String,
  
  // Référence
  relatedId: String, // ID de l'entité concernée (peut être MongoDB ou PostgreSQL)
  relatedModel: String, // "Exam", "Course", "Note", "Message", etc.
  
  // État
  isRead: Boolean,
  readAt: Date,
  
  // Action
  actionUrl: String, // Lien vers la page concernée
  
  // Métadonnées
  createdAt: Date
}

// Index
db.notifications.createIndex({ userId: 1, isRead: 1, createdAt: -1 })
db.notifications.createIndex({ createdAt: 1 }, { expireAfterSeconds: 2592000 }) // TTL: 30 jours
```

---

## 🕸️ Neo4j - Relations Complexes & Graphes

### Nœuds Principaux
```cypher
// Étudiant (référence vers PostgreSQL)
CREATE (:Etudiant {
  id: "ETU001",
  nom: "Martin",
  prenom: "Jean",
  matricule: "2024001"
})

// Enseignant (référence vers PostgreSQL)
CREATE (:Enseignant {
  id: "ENS001",
  nom: "Dupont",
  prenom: "Marie"
})

// Cours (référence vers MongoDB)
CREATE (:Cours {
  id: "COURS001",
  titre: "Bases de Données Avancées",
  niveau: "Intermediaire",
  categorie: "Informatique"
})

// Compétence
CREATE (:Competence {
  id: "COMP001",
  nom: "Modélisation de données",
  description: "..."
})
```

### Relations Principales
```cypher
// Inscription d'un étudiant à un cours
(:Etudiant {id: "ETU001"})-[:INSCRIT_A {
  dateInscription: datetime(),
  progression: 65,
  statut: "actif"
}]->(:Cours {id: "COURS001"})

// Validation d'un cours avec note
(:Etudiant {id: "ETU001"})-[:A_VALIDE {
  note: 15.5,
  date: date('2024-03-15')
}]->(:Cours {id: "COURS001"})

// Prérequis entre cours
(:Cours {id: "COURS001"})-[:PREREQUIS_DE]->(:Cours {id: "COURS002"})

// Recommandations de cours
(:Cours {id: "COURS001"})-[:RECOMMANDE_APRES {
  score: 0.9,
  raison: "Progression logique"
}]->(:Cours {id: "COURS002"})

// Réseau social entre étudiants
(:Etudiant {id: "ETU001"})-[:ETUDIE_AVEC {
  affinite: 0.85,
  coursCommuns: ["COURS001", "COURS003"]
}]->(:Etudiant {id: "ETU002"})

// Développement de compétences
(:Cours {id: "COURS001"})-[:DEVELOPPE]->(:Competence {id: "COMP001"})
(:Etudiant {id: "ETU001"})-[:POSSEDE {
  niveau: "expert",
  dateAcquisition: date('2024-03-20')
}]->(:Competence {id: "COMP001"})
```

### Requêtes Cypher Exemple
```cypher
// Recommandations intelligentes pour un étudiant
MATCH (s:Etudiant {id: "ETU001"})-[:A_VALIDE]->(c1:Cours)
MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
RETURN c2.id AS courseId, c2.titre, c2.niveau
ORDER BY c2.niveau
LIMIT 5

// Parcours d'apprentissage recommandé
MATCH path = (c1:Cours {id: "COURS001"})-[:PREREQUIS_DE*]->(c2:Cours)
RETURN path
LIMIT 10

// Étudiants avec compétences similaires
MATCH (s1:Etudiant {id: "ETU001"})-[:POSSEDE]->(comp:Competence)<-[:POSSEDE]-(s2:Etudiant)
WHERE s1 <> s2
RETURN s2.id, s2.nom, COUNT(comp) AS competencesCommunes
ORDER BY competencesCommunes DESC
LIMIT 5
```

---

## 🔴 Redis - Cache & Sessions

### Utilisation Principale
```javascript
// Sessions utilisateur
SET session:USER123 "{\"userId\":\"ETU001\",\"role\":\"student\",\"expires\":1735689600}" EX 3600

// Cache des cours populaires
SET cache:course:popular "[{id: 'COURS001', ...}]" EX 3600

// Cache des recommandations
SET cache:recommendations:ETU001 "[{courseId: 'COURS002', score: 0.9}]" EX 3600

// Rate limiting
INCR rate:limit:USER123:login
EXPIRE rate:limit:USER123:login 60

// Données temporaires d'examen
SET exam:session:EXAM001:ETU001 "{\"startedAt\":\"2024-03-20T10:00:00Z\",\"answers\":{...}}" EX 7200
```

### Collection: `notifications`
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  
  // Contenu notification
  type: String, // "exam" | "grade" | "message" | "course" | "payment"
  title: String,
  message: String,
  
  // Référence
  relatedId: ObjectId, // ID de l'entité concernée
  relatedModel: String, // "Exam", "Course", "Message", etc.
  
  // État
  isRead: Boolean,
  readAt: Date,
  
  // Action
  actionUrl: String, // Lien vers la page concernée
  
  // Métadonnées
  createdAt: Date
}

// Index
db.notifications.createIndex({ userId: 1, isRead: 1, createdAt: -1 })
db.notifications.createIndex({ createdAt: 1 }, { expireAfterSeconds: 2592000 }) // TTL: 30 jours
```

---

## 🏗️ Architecture du Projet

```
cipher-pol/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js         # Connexions toutes DBs (PostgreSQL, MongoDB, Neo4j, Redis)
│   │   │   ├── postgres.js         # Client PostgreSQL
│   │   │   ├── mongodb.js          # Client MongoDB (Mongoose)
│   │   │   ├── neo4j.js            # Driver Neo4j
│   │   │   ├── redis.js            # Client Redis
│   │   │   ├── jwt.js              # Configuration JWT
│   │   │   └── upload.js           # Configuration Multer
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Course.js
│   │   │   ├── Exam.js
│   │   │   ├── Submission.js
│   │   │   ├── Grade.js
│   │   │   ├── Conversation.js
│   │   │   ├── Message.js
│   │   │   ├── ForumPost.js
│   │   │   ├── Payment.js
│   │   │   └── Notification.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── courseController.js
│   │   │   ├── examController.js
│   │   │   ├── submissionController.js
│   │   │   ├── gradeController.js
│   │   │   ├── messageController.js
│   │   │   ├── forumController.js
│   │   │   ├── paymentController.js
│   │   │   └── notificationController.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── user.routes.js
│   │   │   ├── course.routes.js
│   │   │   ├── exam.routes.js
│   │   │   ├── submission.routes.js
│   │   │   ├── grade.routes.js
│   │   │   ├── message.routes.js
│   │   │   ├── forum.routes.js
│   │   │   ├── payment.routes.js
│   │   │   └── notification.routes.js
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js      # Vérification JWT
│   │   │   ├── role.middleware.js      # Vérification rôles
│   │   │   ├── validation.middleware.js # Validation Joi/Zod
│   │   │   ├── upload.middleware.js    # Upload fichiers
│   │   │   ├── error.middleware.js     # Gestion erreurs
│   │   │   └── rateLimit.middleware.js # Rate limiting
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── userService.js          # Service utilisateurs (PostgreSQL)
│   │   │   ├── courseService.js        # Service cours (MongoDB + Neo4j + Redis)
│   │   │   ├── examService.js          # Service examens (MongoDB)
│   │   │   ├── gradeService.js         # Calculs notes (PostgreSQL)
│   │   │   ├── enrollmentService.js    # Inscriptions (PostgreSQL + Neo4j + MongoDB)
│   │   │   ├── recommendationService.js # Recommandations (Neo4j + MongoDB + Redis)
│   │   │   ├── emailService.js         # Envoi emails
│   │   │   ├── storageService.js       # Gestion fichiers
│   │   │   ├── notificationService.js  # Push notifications
│   │   │   └── syncService.js          # Synchronisation entre DBs (Event-driven)
│   │   ├── utils/
│   │   │   ├── validators.js           # Schémas validation
│   │   │   ├── helpers.js              # Fonctions utilitaires
│   │   │   └── constants.js            # Constantes
│   │   ├── events/
│   │   │   ├── eventBus.js             # Event bus (RabbitMQ/Kafka)
│   │   │   ├── handlers/
│   │   │   │   ├── courseHandlers.js   # Handlers événements cours
│   │   │   │   ├── enrollmentHandlers.js
│   │   │   │   └── gradeHandlers.js
│   │   ├── socket/
│   │   │   └── socketHandler.js        # Gestion Socket.io
│   │   └── server.js
│   ├── uploads/                        # Stockage temporaire
│   │   ├── courses/
│   │   ├── avatars/
│   │   └── documents/
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── assets/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/                 # Composants réutilisables
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   └── Loader.jsx
│   │   │   ├── layout/
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   └── Footer.jsx
│   │   │   ├── auth/
│   │   │   │   ├── LoginForm.jsx
│   │   │   │   └── RegisterForm.jsx
│   │   │   ├── courses/
│   │   │   │   ├── CourseCard.jsx
│   │   │   │   ├── CourseList.jsx
│   │   │   │   ├── CourseDetail.jsx
│   │   │   │   └── MaterialViewer.jsx
│   │   │   ├── exams/
│   │   │   │   ├── ExamCard.jsx
│   │   │   │   ├── QuestionItem.jsx
│   │   │   │   └── ExamTimer.jsx
│   │   │   ├── dashboard/
│   │   │   │   ├── StudentDashboard.jsx
│   │   │   │   ├── TeacherDashboard.jsx
│   │   │   │   └── AdminDashboard.jsx
│   │   │   └── messaging/
│   │   │       ├── ChatList.jsx
│   │   │       ├── ChatWindow.jsx
│   │   │       └── MessageInput.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Courses.jsx
│   │   │   ├── CourseDetails.jsx
│   │   │   ├── Exams.jsx
│   │   │   ├── TakeExam.jsx
│   │   │   ├── Grades.jsx
│   │   │   ├── Messages.jsx
│   │   │   ├── Forum.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── NotFound.jsx
│   │   ├── services/
│   │   │   ├── api.js                  # Configuration Axios
│   │   │   ├── authService.js
│   │   │   ├── courseService.js
│   │   │   ├── examService.js
│   │   │   ├── gradeService.js
│   │   │   ├── messageService.js
│   │   │   └── socketService.js
│   │   ├── store/                      # Redux/Zustand
│   │   │   ├── store.js
│   │   │   ├── slices/
│   │   │   │   ├── authSlice.js
│   │   │   │   ├── courseSlice.js
│   │   │   │   └── uiSlice.js
│   │   │   └── index.js
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   ├── useCourses.js
│   │   │   └── useSocket.js
│   │   ├── utils/
│   │   │   ├── validators.js
│   │   │   ├── formatters.js
│   │   │   └── constants.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
├── .gitignore
├── README.md
└── context.md                          # CE FICHIER
```

---

## 🐳 Configuration Docker

### docker-compose.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: cipher_pol_postgres
    restart: always
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: cipher_pol_2025
      POSTGRES_DB: cipher_pol
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./backend/src/scripts/init-postgres.sql:/docker-entrypoint-initdb.d/init.sql:ro
    networks:
      - cipher-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin"]
      interval: 10s
      timeout: 5s
      retries: 5

  mongodb:
    image: mongo:7.0
    container_name: cipher_pol_mongodb
    restart: always
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: cipher_pol_2025
      MONGO_INITDB_DATABASE: cipher_pol
    volumes:
      - mongo-data:/data/db
      - ./backend/src/scripts/init-mongo.js:/docker-entrypoint-initdb.d/init.js:ro
    networks:
      - cipher-network
    healthcheck:
      test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
      interval: 10s
      timeout: 5s
      retries: 5

  neo4j:
    image: neo4j:5.15
    container_name: cipher_pol_neo4j
    restart: always
    ports:
      - "7474:7474"  # HTTP
      - "7687:7687"  # Bolt
    environment:
      NEO4J_AUTH: neo4j/cipher_pol_2025
      NEO4J_PLUGINS: '["apoc"]'
      NEO4J_dbms_memory_heap_max__size: 2G
      NEO4J_dbms_memory_pagecache_size: 1G
    volumes:
      - neo4j-data:/data
      - neo4j-logs:/logs
      - neo4j-import:/var/lib/neo4j/import
    networks:
      - cipher-network
    healthcheck:
      test: ["CMD", "cypher-shell", "-u", "neo4j", "-p", "cipher_pol_2025", "RETURN 1"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: cipher_pol_redis
    restart: always
    ports:
      - "6379:6379"
    command: redis-server --requirepass cipher_pol_2025
    volumes:
      - redis-data:/data
    networks:
      - cipher-network
    healthcheck:
      test: ["CMD", "redis-cli", "--raw", "incr", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

  backend:
    build: ./backend
    container_name: cipher_pol_backend
    restart: always
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: development
      PORT: 5000
      
      # PostgreSQL
      POSTGRES_HOST: postgres
      POSTGRES_PORT: 5432
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: cipher_pol_2025
      POSTGRES_DB: cipher_pol
      
      # MongoDB
      MONGO_URI: mongodb://admin:cipher_pol_2025@mongodb:27017/cipher_pol?authSource=admin
      
      # Neo4j
      NEO4J_URI: bolt://neo4j:7687
      NEO4J_USER: neo4j
      NEO4J_PASSWORD: cipher_pol_2025
      
      # Redis
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_PASSWORD: cipher_pol_2025
      
      # JWT
      JWT_SECRET: your_super_secret_jwt_key_change_in_production
      JWT_EXPIRE: 7d
      JWT_REFRESH_EXPIRE: 30d
      
      # CORS
      CORS_ORIGIN: http://localhost:3000
    volumes:
      - ./backend:/app
      - /app/node_modules
      - uploads:/app/uploads
    depends_on:
      postgres:
        condition: service_healthy
      mongodb:
        condition: service_healthy
      neo4j:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - cipher-network

  frontend:
    build: ./frontend
    container_name: cipher_pol_frontend
    restart: always
    ports:
      - "3000:3000"
    environment:
      REACT_APP_API_URL: http://localhost:5000/api
      REACT_APP_SOCKET_URL: http://localhost:5000
    volumes:
      - ./frontend:/app
      - /app/node_modules
    depends_on:
      - backend
    networks:
      - cipher-network

volumes:
  postgres-data:
  mongo-data:
  neo4j-data:
  neo4j-logs:
  neo4j-import:
  redis-data:
  uploads:

networks:
  cipher-network:
    driver: bridge
```

### backend/Dockerfile
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 5000

CMD ["npm", "run", "dev"]
```

### frontend/Dockerfile
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

---

## 🔄 Flux de Données et Synchronisation

### Principe : Event-Driven Architecture

La synchronisation entre les bases de données utilise un pattern event-driven pour garantir la cohérence.

### 1. **Création d'un Utilisateur**
```
Client → API
  ↓
1. PostgreSQL: INSERT Utilisateur, Etudiant (données identitaires)
  ↓
2. Neo4j: CREATE (:Etudiant {id: "ETU001", nom: "..."})
  ↓
3. Confirmation au Client
```

### 2. **Création d'un Cours**
```
Client → API
  ↓
1. MongoDB: INSERT Cours (document complet avec supports)
  ↓
2. Neo4j: CREATE (:Cours {id: "COURS001", titre: "..."})
  ↓
3. PostgreSQL: (Optionnel) Enregistrement initial enseignant
  ↓
4. Confirmation au Client
```

### 3. **Inscription à un Cours**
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

### 4. **Passage d'un Examen**
```
Client → API "Charger examen"
  ↓
1. MongoDB: FIND Examen (avec toutes les questions)
  ↓
2. Client passe l'examen
  ↓
3. Client soumet les réponses
  ↓
4. PostgreSQL: INSERT Note (transaction critique ACID)
  ↓
5. MongoDB: UPDATE statistiques examen
  ↓
6. Neo4j: CREATE (etudiant)-[:A_VALIDE {note: 15.5}]->(cours)
  ↓
7. Redis: Invalidate cache dashboard étudiant
```

### 5. **Recommandations de Cours**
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

### 6. **Tableau de Bord Étudiant**
```
Client → API "Dashboard ETU001"
  ↓
Requêtes Parallèles (Promise.all):
├── PostgreSQL:
│   ├── Profil étudiant
│   ├── Dernières notes
│   └── Paiements en attente
│
├── MongoDB:
│   ├── Cours inscrits (avec progression)
│   └── Prochains examens
│
├── Neo4j:
│   ├── Recommandations personnalisées
│   ├── Compétences à acquérir
│   └── Réseau d'étudiants
│
└── Redis:
    └── Cache invalidation si nécessaire
  ↓
Agrégation des résultats
  ↓
Retour au Client (JSON unifié)
```

### Exemple de Service Unifié

```javascript
// services/courseService.js
const { postgres, mongo, neo4j, redis } = require('../config/database');

class CourseService {
  async enrollStudent(studentId, courseId) {
    // 1. Vérifier disponibilité (PostgreSQL)
    const student = await postgres.query(
      'SELECT * FROM etudiants WHERE id = $1', [studentId]
    );
    if (!student) throw new Error('Student not found');

    // 2. Transaction PostgreSQL (intégrité ACID)
    await postgres.transaction(async (tx) => {
      await tx.query(
        'INSERT INTO inscriptions (id_etudiant, id_cours, date_inscription) VALUES ($1, $2, NOW())',
        [studentId, courseId]
      );
    });

    // 3. Créer relation Neo4j (asynchrone)
    await neo4j.run(`
      MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
      CREATE (s)-[:INSCRIT_A {
        dateInscription: datetime(),
        progression: 0,
        statut: 'actif'
      }]->(c)
    `, { studentId, courseId });

    // 4. Mettre à jour stats MongoDB (asynchrone)
    await mongo.collection('courses').updateOne(
      { _id: courseId },
      { 
        $inc: { 'stats.totalEnrollments': 1 },
        $addToSet: { 'enrolledStudents': studentId }
      }
    );

    // 5. Invalider caches Redis
    await redis.del(`student:${studentId}:courses`);
    await redis.del(`course:${courseId}:students`);

    return { success: true, message: 'Enrollment successful' };
  }

  async getCourseRecommendations(studentId, limit = 5) {
    // 1. Vérifier cache Redis
    const cached = await redis.get(`recommendations:${studentId}`);
    if (cached) return JSON.parse(cached);

    // 2. Obtenir recommandations Neo4j
    const result = await neo4j.run(`
      MATCH (s:Etudiant {id: $studentId})-[:A_VALIDE]->(c1:Cours)
      MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
      WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
      RETURN c2.id AS courseId, COUNT(*) AS score
      ORDER BY score DESC
      LIMIT $limit
    `, { studentId, limit });

    const courseIds = result.records.map(r => r.get('courseId'));

    // 3. Récupérer détails MongoDB
    const courses = await mongo.collection('courses').find({
      _id: { $in: courseIds }
    }).toArray();

    // 4. Mettre en cache (1 heure)
    await redis.setex(
      `recommendations:${studentId}`,
      3600,
      JSON.stringify(courses)
    );

    return courses;
  }
}
```

---

## 🔒 Configuration Sécurité

### Variables d'environnement (.env)
```env
# Application
NODE_ENV=development
PORT=5000

# PostgreSQL (Données transactionnelles)
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=admin
POSTGRES_PASSWORD=cipher_pol_2025
POSTGRES_DB=cipher_pol
POSTGRES_SSL=false

# PostgreSQL Test
POSTGRES_TEST_DB=cipher_pol_test

# MongoDB (Contenu riche)
MONGO_URI=mongodb://admin:cipher_pol_2025@localhost:27017/cipher_pol?authSource=admin
MONGO_URI_TEST=mongodb://admin:cipher_pol_2025@localhost:27017/cipher_pol_test?authSource=admin

# Neo4j (Relations & Graphes)
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=cipher_pol_2025

# Redis (Cache & Sessions)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=cipher_pol_2025

# JWT
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_token_secret_key
JWT_REFRESH_EXPIRE=30d

# CORS
CORS_ORIGIN=http://localhost:3000

# Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Email (optionnel - Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Payment (optionnel - Stripe)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Event Bus (optionnel - RabbitMQ/Kafka)
EVENT_BUS_HOST=localhost
EVENT_BUS_PORT=5672
EVENT_BUS_USER=guest
EVENT_BUS_PASSWORD=guest
```

### Configuration Database (backend/src/config/database.js)
```javascript
const { Pool } = require('pg');
const mongoose = require('mongoose');
const neo4j = require('neo4j-driver');
const redis = require('redis');

// PostgreSQL
const postgres = new Pool({
  host: process.env.POSTGRES_HOST,
  port: process.env.POSTGRES_PORT,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// MongoDB
const mongo = mongoose;
mongo.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Neo4j
const neo4jDriver = neo4j.driver(
  process.env.NEO4J_URI,
  neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
);

// Redis
const redisClient = redis.createClient({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisClient.connect();

module.exports = {
  postgres,
  mongo,
  neo4j: neo4jDriver.session(),
  redis: redisClient
};
```

### Middleware de sécurité (backend/src/middleware/auth.middleware.js)
```javascript
const jwt = require('jsonwebtoken');
const { postgres } = require('../config/database');

exports.protect = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Accès non autorisé' 
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Récupérer utilisateur depuis PostgreSQL
    const result = await postgres.query(
      'SELECT id, email, role, first_name, last_name, is_active FROM utilisateurs WHERE id = $1',
      [decoded.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }
    
    req.user = result.rows[0];
    
    if (!req.user.is_active) {
      return res.status(401).json({ 
        success: false, 
        message: 'Compte désactivé' 
      });
    }
    
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Token invalide' 
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas les permissions nécessaires'
      });
    }
    next();
  };
};
```

---

## 📋 Modules Fonctionnels

| Module | Fonctionnalités |
|--------|-----------------|
| **Gestion des utilisateurs** | Inscription, authentification, rôles (Admin/Enseignant/Étudiant), profils |
| **Gestion des cours** | Création, organisation, diffusion de supports (PDF, vidéos), inscription |
| **Examens en ligne** | QCM, questions ouvertes, minuterie, correction automatique/manuelle |
| **Gestion des notes** | Calcul automatique, relevés de notes, statistiques |
| **Suivi de progression** | Tableau de bord personnel, progression par cours |
| **Messagerie** | Communication directe, conversations de groupe, temps réel |
| **Forum** | Discussions par cours, réponses, votes, épinglage |
| **Paiement** | Inscription, achat contenus premium, historique transactions |
| **Notifications** | Alertes examens, nouveaux cours, messages, notes |

---

## 🔄 API REST Endpoints

### Authentication
```
POST   /api/auth/register          - Inscription
POST   /api/auth/login             - Connexion
POST   /api/auth/logout            - Déconnexion
POST   /api/auth/refresh-token     - Refresh JWT
POST   /api/auth/forgot-password   - Mot de passe oublié
POST   /api/auth/reset-password    - Réinitialiser mot de passe
GET    /api/auth/me                - Utilisateur connecté
```

### Users
```
GET    /api/users                  - Liste utilisateurs (Admin)
GET    /api/users/:id              - Détails utilisateur
PUT    /api/users/:id              - Modifier utilisateur
DELETE /api/users/:id              - Supprimer utilisateur (Admin)
PUT    /api/users/:id/avatar       - Upload avatar
GET    /api/users/:id/courses      - Cours d'un utilisateur
```

### Courses
```
GET    /api/courses                - Liste cours (+ filtres)
POST   /api/courses                - Créer cours (Enseignant)
GET    /api/courses/:id            - Détails cours
PUT    /api/courses/:id            - Modifier cours (Enseignant)
DELETE /api/courses/:id            - Supprimer cours (Enseignant/Admin)
POST   /api/courses/:id/enroll     - S'inscrire à un cours
DELETE /api/courses/:id/enroll     - Se désinscrire
GET    /api/courses/recommendations - Recommandations personnalisées

### Exams
```
GET    /api/exams                  - Liste examens
POST   /api/exams                  - Créer examen (Enseignant)
GET    /api/exams/:id              - Détails examen
PUT    /api/exams/:id              - Modifier examen (Enseignant)
DELETE /api/exams/:id              - Supprimer examen (Enseignant/Admin)
GET    /api/exams/:id/take         - Charger examen pour passage
POST   /api/exams/:id/submit       - Soumettre examen
```

### Grades
```
GET    /api/grades                 - Mes notes (Étudiant)
GET    /api/grades/:courseId       - Notes d'un cours
GET    /api/grades/student/:id     - Notes d'un étudiant (Enseignant/Admin)
```

### Recommendations
```
GET    /api/recommendations        - Recommandations personnalisées
GET    /api/recommendations/courses/:id - Cours similaires
```

### Forum
```
GET    /api/forum/:courseId        - Posts d'un cours
POST   /api/forum/:courseId        - Créer post
GET    /api/forum/posts/:id        - Détails post
POST   /api/forum/posts/:id/reply  - Répondre à un post
PUT    /api/forum/posts/:id/like   - Liker un post
```

### Messages
```
GET    /api/messages/conversations - Mes conversations
GET    /api/messages/:conversationId - Messages d'une conversation
POST   /api/messages               - Envoyer message
PUT    /api/messages/:id/read      - Marquer comme lu
```

### Payments
```
GET    /api/payments               - Mes paiements (Étudiant)
POST   /api/payments               - Créer paiement
GET    /api/payments/:id           - Détails paiement
POST   /api/payments/:id/verify    - Vérifier paiement (Webhook)
```

### Notifications
```
GET    /api/notifications          - Mes notifications
PUT    /api/notifications/:id/read - Marquer comme lue
PUT    /api/notifications/read-all - Tout marquer comme lu
```