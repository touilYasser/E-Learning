const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const ForumPost = require('../models/ForumPost');
const Notification = require('../models/Notification');

const courseNames = [
  'Introduction à la Programmation', 'Algorithmes et Structures de Données',
  'Développement Web Full Stack', 'Base de Données Avancées',
  'Intelligence Artificielle', 'Machine Learning', 'Sécurité Informatique',
  'Développement Mobile', 'Cloud Computing', 'DevOps et CI/CD',
  'Architecture Logicielle', 'Design Patterns', 'React Avancé',
  'Node.js Backend', 'MongoDB et NoSQL', 'GraphQL', 'Microservices',
  'Docker et Kubernetes', 'AWS Cloud', 'Blockchain'
];

const categories = ['Programming', 'Web Development', 'Data Science', 'Mobile', 'DevOps', 'Cloud', 'Security'];
const levels = ['Beginner', 'Intermediate', 'Advanced'];

const tags = [
  'javascript', 'python', 'react', 'nodejs', 'mongodb', 'sql', 'aws', 'docker',
  'kubernetes', 'machine-learning', 'ai', 'blockchain', 'security', 'devops'
];

/**
 * Génère un slug à partir d'un titre
 */
const generateSlug = (title) => {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

/**
 * Génère des cours
 */
const seedCourses = async (teachers) => {
  const courses = [];
  const courseCount = Math.min(courseNames.length, teachers.length * 2);

  for (let i = 0; i < courseCount; i++) {
    const teacher = teachers[Math.floor(Math.random() * teachers.length)];
    const title = courseNames[i % courseNames.length];
    let slug = `${generateSlug(title)}-${i + 1}`;
    
    // Vérifier si un cours avec ce slug existe déjà
    let existingCourse = await Course.findOne({ slug });
    
    // Si le cours existe déjà, l'ajouter à la liste et passer au suivant
    if (existingCourse) {
      courses.push(existingCourse);
      if (i % 5 === 0) process.stdout.write(`  📚 ${i + 1}/${courseCount} cours traités...\r`);
      continue;
    }
    
    const category = categories[Math.floor(Math.random() * categories.length)];
    const level = levels[Math.floor(Math.random() * levels.length)];
    const isPremium = Math.random() > 0.6; // 40% de cours premium
    const price = isPremium ? [99, 149, 199, 249, 299][Math.floor(Math.random() * 5)] : 0;

    // Générer des matériaux
    const materialCount = Math.floor(Math.random() * 8) + 5; // 5-12 matériaux
    const materials = [];
    for (let j = 0; j < materialCount; j++) {
      const materialTypes = ['video', 'pdf', 'document', 'link'];
      const materialType = materialTypes[Math.floor(Math.random() * materialTypes.length)];
      materials.push({
        type: materialType,
        title: `${materialType === 'video' ? 'Vidéo' : materialType === 'pdf' ? 'PDF' : 'Document'} ${j + 1}`,
        description: `Contenu du ${materialType} ${j + 1}`,
        url: `https://example.com/${materialType}/${j + 1}`,
        fileSize: materialType === 'video' ? Math.floor(Math.random() * 500000000) + 100000000 : Math.floor(Math.random() * 10000000) + 1000000,
        duration: materialType === 'video' ? Math.floor(Math.random() * 1800) + 300 : null,
        order: j
      });
    }

    // Générer des tags
    const courseTags = [];
    const tagCount = Math.floor(Math.random() * 4) + 2; // 2-5 tags
    for (let j = 0; j < tagCount; j++) {
      const tag = tags[Math.floor(Math.random() * tags.length)];
      if (!courseTags.includes(tag)) {
        courseTags.push(tag);
      }
    }

    // Images par défaut pour les cours (utiliser des URLs d'images placeholder)
    const defaultImages = [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1551650975-87deedd944c3?w=800&h=400&fit=crop',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=400&fit=crop'
    ];
    const thumbnail = defaultImages[Math.floor(Math.random() * defaultImages.length)];
    
    const courseData = {
      title,
      slug,
      description: `Ce cours vous apprendra tout ce que vous devez savoir sur ${title}. Vous découvrirez les concepts fondamentaux, les meilleures pratiques et des exemples concrets.`,
      thumbnail,
      teacherId: teacher.id.toString(),
      category,
      level,
      tags: courseTags,
      isPremium,
      price,
      materials,
      maxStudents: Math.random() > 0.7 ? Math.floor(Math.random() * 50) + 20 : 0, // 30% ont une limite
      isPublished: true, // Tous les cours sont publiés par défaut
      stats: {
        totalEnrollments: 0,
        averageRating: Math.random() * 1.5 + 3.5, // Entre 3.5 et 5.0
        nbValidations: 0,
        tauxReussite: Math.random() * 20 + 70 // Entre 70% et 90%
      }
    };

    try {
      const course = await Course.create(courseData);
      courses.push(course);
      if (i % 5 === 0) process.stdout.write(`  📚 ${i + 1}/${courseCount} cours créés...\r`);
    } catch (error) {
      // Si erreur de duplication, essayer de récupérer le cours existant
      if (error.code === 11000 && error.keyPattern && error.keyPattern.slug) {
        try {
          const existingCourse = await Course.findOne({ slug });
          if (existingCourse) {
            courses.push(existingCourse);
            if (i % 5 === 0) process.stdout.write(`  📚 ${i + 1}/${courseCount} cours traités...\r`);
          }
        } catch (findError) {
          // Ignorer l'erreur de recherche
        }
      } else {
        console.error(`  ❌ Erreur création cours ${title}:`, error.message);
      }
    }
  }

  console.log(`\n  ✅ ${courses.length} cours créés`);
  return courses;
};

/**
 * Génère des examens
 */
const seedExams = async (courses, teachers) => {
  const exams = [];
  
  for (const course of courses) {
    // 1-3 examens par cours
    const examCount = Math.floor(Math.random() * 3) + 1;
    
    for (let i = 0; i < examCount; i++) {
      const startDate = new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000); // Derniers 60 jours
      const duration = [30, 45, 60, 90, 120][Math.floor(Math.random() * 5)];
      const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

      // Générer des questions
      const questionCount = Math.floor(Math.random() * 10) + 5; // 5-15 questions
      const questions = [];
      
      for (let j = 0; j < questionCount; j++) {
        const questionType = Math.random() > 0.3 ? 'mcq' : 'open';
        const points = [1, 2, 3, 5][Math.floor(Math.random() * 4)];
        const difficulty = ['easy', 'medium', 'hard'][Math.floor(Math.random() * 3)];
        
        if (questionType === 'mcq' || questionType === 'multiple') {
          const optionCount = Math.floor(Math.random() * 3) + 3; // 3-5 options
          const options = [];
          const correctIndex = Math.floor(Math.random() * optionCount);
          for (let k = 0; k < optionCount; k++) {
            options.push({
              text: `Option ${k + 1}`,
              isCorrect: k === correctIndex
            });
          }
          questions.push({
            type: questionType,
            question: `Question ${j + 1}: Quel est le concept principal abordé dans cette section ?`,
            options,
            points,
            order: j,
            difficulty,
            explanation: 'La réponse correcte est l\'option sélectionnée.'
          });
        } else {
          questions.push({
            type: 'open',
            question: `Question ${j + 1}: Expliquez en détail le concept abordé dans cette leçon.`,
            points,
            order: j,
            difficulty,
            sampleAnswer: 'Voici un exemple de réponse attendue pour cette question ouverte.',
            keywords: ['concept', 'détail', 'explication']
          });
        }
      }

      const examData = {
        courseId: course._id,
        title: `Examen ${i + 1} - ${course.title}`,
        description: `Examen pour le cours ${course.title}`,
        startDate,
        endDate,
        duration,
        passingScore: 60,
        attemptsAllowed: 1,
        questions,
        isPublished: true, // Tous les examens sont publiés pour la cohérence
        instructions: 'Lisez attentivement chaque question avant de répondre. Vous avez le temps indiqué pour compléter l\'examen.',
        createdBy: course.teacherId // Champ requis
      };

      try {
        const exam = await Exam.create(examData);
        exams.push(exam);
      } catch (error) {
        console.error(`  ❌ Erreur création examen:`, error.message);
      }
    }
  }

  console.log(`  ✅ ${exams.length} examens créés`);
  return exams;
};

/**
 * Génère des conversations et messages
 */
const seedMessages = async (users) => {
  const conversations = [];
  const messages = [];
  
  // Créer des conversations entre utilisateurs
  const conversationCount = Math.floor(users.length * 0.3); // 30% des utilisateurs ont des conversations
  
  for (let i = 0; i < conversationCount; i++) {
    const participants = [];
    while (participants.length < 2) {
      const user = users[Math.floor(Math.random() * users.length)];
      if (!participants.includes(user.id.toString())) {
        participants.push(user.id.toString());
      }
    }

    try {
      const conversation = await Conversation.create({
        participants,
        type: 'direct',
        lastMessageAt: new Date()
      });
      conversations.push(conversation);

      // Créer 3-10 messages par conversation
      const messageCount = Math.floor(Math.random() * 8) + 3;
      for (let j = 0; j < messageCount; j++) {
        const senderId = participants[Math.floor(Math.random() * participants.length)];
        const message = await Message.create({
          conversationId: conversation._id,
          senderId,
          content: `Message ${j + 1} dans la conversation`,
          type: 'text'
        });
        messages.push(message);
      }

      // Mettre à jour la date du dernier message
      conversation.lastMessageAt = messages[messages.length - 1].createdAt;
      await conversation.save();
    } catch (error) {
      // Ignorer les erreurs
    }
  }

  console.log(`  ✅ ${conversations.length} conversations créées`);
  console.log(`  ✅ ${messages.length} messages créés`);
  return { conversations, messages };
};

/**
 * Génère des posts de forum
 */
const seedForumPosts = async (courses, users) => {
  const posts = [];
  
  for (const course of courses) {
    // 2-5 posts par cours
    const postCount = Math.floor(Math.random() * 4) + 2;
    
    for (let i = 0; i < postCount; i++) {
      const author = users[Math.floor(Math.random() * users.length)];
      const isPinned = i === 0 && Math.random() > 0.7; // 30% de chance que le premier soit épinglé
      
      const postData = {
        courseId: course._id,
        authorId: author.id.toString(),
        title: `Question sur ${course.title} - Post ${i + 1}`,
        content: `Bonjour, j'aimerais avoir des informations sur ${course.title}. Pouvez-vous m'aider ?`,
        tags: course.tags.slice(0, Math.floor(Math.random() * 3) + 1),
        views: Math.floor(Math.random() * 100),
        likes: [],
        isPinned,
        isClosed: Math.random() > 0.9, // 10% fermés
        replies: []
      };

      // Ajouter 0-5 réponses
      const replyCount = Math.floor(Math.random() * 6);
      for (let j = 0; j < replyCount; j++) {
        const replyAuthor = users[Math.floor(Math.random() * users.length)];
        postData.replies.push({
          authorId: replyAuthor.id.toString(),
          content: `Réponse ${j + 1} à la question`,
          likes: [],
          isAccepted: j === 0 && Math.random() > 0.8 // 20% de chance que la première réponse soit acceptée
        });
      }

      try {
        const post = await ForumPost.create(postData);
        posts.push(post);
      } catch (error) {
        console.error(`  ❌ Erreur création post forum:`, error.message);
      }
    }
  }

  console.log(`  ✅ ${posts.length} posts de forum créés`);
  return posts;
};

/**
 * Génère des notifications
 */
const seedNotifications = async (users, courses, exams) => {
  const notifications = [];
  
  // Vérifier que nous avons des données
  if (!exams || exams.length === 0) {
    console.log(`  ℹ️  Aucun examen disponible, pas de notifications d'examen à créer`);
  }
  if (!courses || courses.length === 0) {
    console.log(`  ℹ️  Aucun cours disponible, pas de notifications de cours à créer`);
  }
  
  // Créer des notifications pour 50% des utilisateurs
  const notifiedUsers = users.slice(0, Math.floor(users.length * 0.5));
  
  for (const user of notifiedUsers) {
    const notificationCount = Math.floor(Math.random() * 5) + 1; // 1-5 notifications par utilisateur
    
    for (let i = 0; i < notificationCount; i++) {
      // Filtrer les types disponibles selon les données
      const availableTypes = [];
      if (exams && exams.length > 0) availableTypes.push('exam');
      if (courses && courses.length > 0) availableTypes.push('course');
      availableTypes.push('grade', 'message', 'forum');
      
      if (availableTypes.length === 0) continue;
      
      const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
      
      let title, message, relatedId, relatedModel;
      
      switch (type) {
        case 'exam':
          if (exams && exams.length > 0) {
            const exam = exams[Math.floor(Math.random() * exams.length)];
            if (exam && exam.title) {
              title = 'Nouvel examen disponible';
              message = `Un nouvel examen est disponible: ${exam.title}`;
              relatedId = exam._id.toString();
              relatedModel = 'Exam';
            } else {
              continue; // Passer cette notification si l'examen n'est pas valide
            }
          } else {
            continue; // Passer cette notification si aucun examen n'est disponible
          }
          break;
        case 'grade':
          title = 'Note disponible';
          message = 'Votre note pour un examen est maintenant disponible.';
          relatedModel = 'Grade';
          break;
        case 'message':
          title = 'Nouveau message';
          message = 'Vous avez reçu un nouveau message.';
          relatedModel = 'Message';
          break;
        case 'course':
          if (courses && courses.length > 0) {
            const course = courses[Math.floor(Math.random() * courses.length)];
            if (course && course.title) {
              title = 'Nouveau cours';
              message = `Un nouveau cours est disponible: ${course.title}`;
              relatedId = course._id.toString();
              relatedModel = 'Course';
            } else {
              continue; // Passer cette notification si le cours n'est pas valide
            }
          } else {
            continue; // Passer cette notification si aucun cours n'est disponible
          }
          break;
        case 'forum':
          title = 'Nouvelle réponse';
          message = 'Quelqu\'un a répondu à votre post sur le forum.';
          relatedModel = 'ForumPost';
          break;
        default:
          continue; // Passer les types non gérés
      }

      // Vérifier que title et message sont définis avant de créer la notification
      if (!title || !message) {
        continue; // Passer cette notification si les données ne sont pas valides
      }

      try {
        const notification = await Notification.create({
          userId: user.id.toString(),
          type,
          title,
          message,
          relatedId,
          relatedModel,
          isRead: Math.random() > 0.5, // 50% lus
          readAt: Math.random() > 0.5 ? new Date() : null
        });
        notifications.push(notification);
      } catch (error) {
        // Ignorer les erreurs
      }
    }
  }

  console.log(`  ✅ ${notifications.length} notifications créées`);
  return notifications;
};

/**
 * Fonction principale de seeding MongoDB
 */
const seedMongo = async (postgresData) => {
  console.log('🍃 Seeding MongoDB...\n');

  // 1. Créer les cours
  console.log('📚 Création des cours...');
  const courses = await seedCourses(postgresData.teachers);

  // 2. Créer les examens
  console.log('\n📝 Création des examens...');
  const exams = await seedExams(courses, postgresData.teachers);

  // 3. Créer les inscriptions (PostgreSQL mais nécessite les cours)
  console.log('\n📋 Création des inscriptions...');
  const seedPostgres = require('./seedPostgres');
  const enrollments = await seedPostgres.seedEnrollments(postgresData.students, courses);
  postgresData.enrollments = enrollments;

  // 4. Créer les notes (PostgreSQL mais nécessite les examens ET les inscriptions)
  console.log('\n📊 Création des notes...');
  const grades = await seedPostgres.seedGrades(postgresData.students, exams, enrollments);
  postgresData.grades = grades;

  // 5. Créer les paiements (PostgreSQL mais nécessite les cours)
  console.log('\n💳 Création des paiements...');
  const payments = await seedPostgres.seedPayments(postgresData.students, courses);
  postgresData.payments = payments;

  // 6. Créer les conversations et messages
  console.log('\n💬 Création des conversations et messages...');
  await seedMessages(postgresData.users);

  // 7. Créer les posts de forum
  console.log('\n📢 Création des posts de forum...');
  await seedForumPosts(courses, postgresData.users);

  // 8. Créer les notifications
  console.log('\n🔔 Création des notifications...');
  await seedNotifications(postgresData.users, courses, exams);

  // Mettre à jour les stats des cours avec les inscriptions
  for (const course of courses) {
    const courseEnrollments = enrollments.filter(e => e.id_cours === course._id.toString());
    course.stats.totalEnrollments = courseEnrollments.length;
    course.enrolledStudents = courseEnrollments.map(e => e.id_etudiant.toString());
    await course.save();
  }

  // S'assurer que tous les examens sont publiés et liés correctement
  for (const exam of exams) {
    if (!exam.isPublished) {
      exam.isPublished = true;
      await exam.save();
    }
  }

  return { courses, exams };
};

module.exports = seedMongo;

