const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const Teacher = require('../models/postgres/Teacher');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const Payment = require('../models/postgres/Payment');
const postgres = require('../config/postgres');

// Données de test
const firstNames = [
  'Ahmed', 'Fatima', 'Mohamed', 'Aicha', 'Hassan', 'Sanae', 'Youssef', 'Khadija',
  'Omar', 'Laila', 'Ali', 'Nadia', 'Karim', 'Souad', 'Mehdi', 'Salma',
  'Amine', 'Imane', 'Bilal', 'Houda', 'Tarik', 'Nabila', 'Rachid', 'Samira',
  'Nabil', 'Meriem', 'Said', 'Zineb', 'Hamza', 'Asmae', 'Anass', 'Ibtissam'
];

const lastNames = [
  'Alaoui', 'Benali', 'Chraibi', 'El Fassi', 'Idrissi', 'Kadiri', 'Lamrani', 'Mansouri',
  'Naciri', 'Ouali', 'Rahmani', 'Saadi', 'Tazi', 'Zahiri', 'Bennani', 'Cherkaoui',
  'Dahbi', 'Fassi', 'Ghazi', 'Hajji', 'Jazouli', 'Kettani', 'Lahlou', 'Mekouar',
  'Naciri', 'Ouazzani', 'Rachidi', 'Sefrioui', 'Tahiri', 'Zahiri', 'Bensaid', 'Chaoui'
];

const filieres = ['Informatique', 'Génie Civil', 'Économie', 'Droit', 'Médecine', 'Ingénierie'];
const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const specializations = [
  'Développement Web', 'Intelligence Artificielle', 'Réseaux', 'Sécurité Informatique',
  'Base de données', 'Mobile Development', 'DevOps', 'Cloud Computing'
];

const courseNames = [
  'Introduction à la Programmation', 'Algorithmes et Structures de Données',
  'Développement Web Full Stack', 'Base de Données Avancées',
  'Intelligence Artificielle', 'Machine Learning', 'Sécurité Informatique',
  'Développement Mobile', 'Cloud Computing', 'DevOps et CI/CD',
  'Architecture Logicielle', 'Design Patterns', 'React Avancé',
  'Node.js Backend', 'MongoDB et NoSQL', 'GraphQL', 'Microservices',
  'Docker et Kubernetes', 'AWS Cloud', 'Blockchain'
];

/**
 * Génère un email aléatoire
 */
const generateEmail = (firstName, lastName, index) => {
  const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'univ.ac.ma'];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index > 0 ? index : ''}@${domain}`;
};

/**
 * Génère un numéro de téléphone aléatoire
 */
const generatePhone = () => {
  return `06${Math.floor(Math.random() * 100000000).toString().padStart(8, '0')}`;
};

/**
 * Génère des utilisateurs
 */
const seedUsers = async (count = 50) => {
  const users = [];
  const usedEmails = new Set();

  // Créer les utilisateurs de test par défaut
  const defaultUsers = [
    { email: 'admin@test.com', password: 'Admin123!', role: 'admin', firstName: 'Admin', lastName: 'User' },
    { email: 'teacher@test.com', password: 'Teacher123!', role: 'teacher', firstName: 'Teacher', lastName: 'User' },
    { email: 'student@test.com', password: 'Test123!', role: 'student', firstName: 'Student', lastName: 'User' },
  ];

  for (const userData of defaultUsers) {
    let user = await User.findByEmail(userData.email);
    if (!user) {
      user = await User.create(userData);
      console.log(`  ✅ ${userData.role} créé: ${userData.email}`);
    } else {
      console.log(`  ℹ️  ${userData.role} existe déjà: ${userData.email}`);
    }
    users.push(user);
    usedEmails.add(userData.email);
  }

  // Créer des utilisateurs aléatoires
  const roles = ['student', 'teacher', 'admin'];
  const roleCounts = { student: 0, teacher: 0, admin: 0 };
  const targetCounts = { student: Math.floor(count * 0.7), teacher: Math.floor(count * 0.25), admin: Math.floor(count * 0.05) };

  for (let i = 0; i < count; i++) {
    const role = roles[Math.floor(Math.random() * roles.length)];
    
    // Limiter le nombre par rôle
    if (roleCounts[role] >= targetCounts[role]) continue;

    let firstName, lastName, email, index = 0;
    do {
      firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      email = generateEmail(firstName, lastName, index);
      index++;
    } while (usedEmails.has(email) && index < 10);

    if (usedEmails.has(email)) continue;

    usedEmails.add(email);
    roleCounts[role]++;

    const userData = {
      email,
      password: 'Test123!',
      role,
      firstName,
      lastName,
      phone: Math.random() > 0.3 ? generatePhone() : null,
      bio: role === 'teacher' 
        ? `Enseignant passionné par ${specializations[Math.floor(Math.random() * specializations.length)]}`
        : role === 'student'
        ? `Étudiant en ${filieres[Math.floor(Math.random() * filieres.length)]}`
        : 'Administrateur de la plateforme',
      avatarUrl: null
    };

    try {
      const user = await User.create(userData);
      users.push(user);
      if (i % 10 === 0) process.stdout.write(`  📝 ${i + 1}/${count} utilisateurs créés...\r`);
    } catch (error) {
      console.error(`  ❌ Erreur création utilisateur ${email}:`, error.message);
    }
  }

  console.log(`\n  ✅ ${users.length} utilisateurs créés au total`);
  return users;
};

/**
 * Génère des étudiants
 */
const seedStudents = async (users) => {
  const students = [];
  const studentUsers = users.filter(u => u.role === 'student');

  for (const user of studentUsers) {
    try {
      let student = await Student.findById(user.id);
      if (!student) {
        const matricule = `STU-${user.id.toString().padStart(6, '0')}`;
        student = await Student.create({
          id: user.id,
          matricule,
          filiere: filieres[Math.floor(Math.random() * filieres.length)],
          niveau: niveaux[Math.floor(Math.random() * niveaux.length)],
          dateInscription: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000) // Dernière année
        });
        students.push(student);
      } else {
        students.push(student);
      }
    } catch (error) {
      console.error(`  ❌ Erreur création étudiant ${user.id}:`, error.message);
    }
  }

  console.log(`  ✅ ${students.length} étudiants créés`);
  return students;
};

/**
 * Génère des enseignants
 */
const seedTeachers = async (users) => {
  const teachers = [];
  const teacherUsers = users.filter(u => u.role === 'teacher');

  for (const user of teacherUsers) {
    try {
      let teacher = await Teacher.findById(user.id);
      if (!teacher) {
        const teacherId = `TEA-${user.id.toString().padStart(6, '0')}`;
        teacher = await Teacher.create({
          id: user.id,
          teacherId,
          specialization: specializations[Math.floor(Math.random() * specializations.length)]
        });
        teachers.push(teacher);
      } else {
        teachers.push(teacher);
      }
    } catch (error) {
      console.error(`  ❌ Erreur création enseignant ${user.id}:`, error.message);
    }
  }

  console.log(`  ✅ ${teachers.length} enseignants créés`);
  return teachers;
};

/**
 * Génère des inscriptions (assure que l'étudiant test est inscrit à tous les cours)
 */
const seedEnrollments = async (students, courses) => {
  const enrollments = [];
  
  // Trouver l'étudiant test par email
  const User = require('../models/postgres/User');
  let testStudentUser = null;
  try {
    testStudentUser = await User.findByEmail('student@test.com');
  } catch (error) {
    // Ignorer
  }
  
  // D'abord, s'assurer que l'étudiant test est inscrit à tous les cours publiés
  if (testStudentUser) {
    const testStudentObj = students.find(s => s.id === testStudentUser.id);
    if (testStudentObj) {
      for (const course of courses) {
        if (!course.isPublished) continue;
        
        const existing = await Enrollment.findByStudentAndCourse(testStudentObj.id, course._id.toString());
        if (!existing) {
          try {
            const enrollment = await Enrollment.create({
              idEtudiant: testStudentObj.id,
              idCours: course._id.toString()
            });
            enrollments.push(enrollment);
          } catch (error) {
            // Ignorer les erreurs
          }
        }
      }
    }
  }
  
  // Ensuite, créer des inscriptions aléatoires pour les autres étudiants
  const enrollmentCount = Math.min(students.length * 3, courses.length * 10); // 3 cours par étudiant en moyenne

  for (let i = 0; i < enrollmentCount; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    const course = courses[Math.floor(Math.random() * courses.length)];
    
    // Ignorer si c'est l'étudiant test (déjà traité)
    if (testStudentUser && student.id === testStudentUser.id) continue;
    
    // Vérifier si l'inscription existe déjà
    const existing = await Enrollment.findByStudentAndCourse(student.id, course._id.toString());
    if (existing) continue;

    try {
      const enrollment = await Enrollment.create({
        idEtudiant: student.id,
        idCours: course._id.toString()
      });
      enrollments.push(enrollment);
    } catch (error) {
      // Ignorer les erreurs de duplication
    }
  }

  console.log(`  ✅ ${enrollments.length} inscriptions créées (étudiant test inscrit à tous les cours publiés)`);
  return enrollments;
};

/**
 * Génère des notes (uniquement pour les étudiants inscrits aux cours des examens)
 */
const seedGrades = async (students, exams, enrollments) => {
  const grades = [];
  
  for (const exam of exams) {
    if (!exam.courseId) continue;
    
    // Trouver uniquement les étudiants inscrits au cours de cet examen
    const courseEnrollments = enrollments.filter(
      e => e.id_cours === exam.courseId.toString()
    );
    const enrolledStudentIds = courseEnrollments.map(e => e.id_etudiant);
    const enrolledStudents = students.filter(s => enrolledStudentIds.includes(s.id));
    
    if (enrolledStudents.length === 0) continue;
    
    // Pour chaque examen, créer des notes pour 60-80% des étudiants inscrits
    const studentsToGrade = enrolledStudents.slice(
      0, 
      Math.floor(enrolledStudents.length * (0.6 + Math.random() * 0.2))
    );
    
    for (const student of studentsToGrade) {
      try {
        // Vérifier si la note existe déjà
        const existingGrades = await Grade.findByStudent(student.id);
        const alreadyExists = existingGrades.some(g => g.id_examen === exam._id.toString());
        if (alreadyExists) continue;

        // Générer un score réaliste
        const maxScore = exam.questions?.reduce((sum, q) => sum + (q.points || 1), 0) || 100;
        const score = Math.floor(Math.random() * maxScore * 0.3 + maxScore * 0.5); // Entre 50% et 80%
        const pourcentage = (score / maxScore) * 100;

        const grade = await Grade.create({
          idEtudiant: student.id,
          idExamen: exam._id.toString(),
          idCours: exam.courseId.toString(),
          score,
          maxScore,
          pourcentage,
          dateExamen: new Date(exam.startDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000), // Dans la semaine suivant l'examen
          commentaire: pourcentage >= 60 ? 'Bien joué !' : pourcentage >= 50 ? 'Peut mieux faire' : 'Travaillez davantage'
        });
        grades.push(grade);
      } catch (error) {
        // Ignorer les erreurs
      }
    }
  }

  console.log(`  ✅ ${grades.length} notes créées (uniquement pour étudiants inscrits)`);
  return grades;
};

/**
 * Génère des paiements
 */
const seedPayments = async (students, courses) => {
  const payments = [];
  const premiumCourses = courses.filter(c => c.isPremium && c.price > 0);
  
  if (premiumCourses.length === 0) {
    console.log(`  ℹ️  Aucun cours premium, pas de paiements à créer`);
    return payments;
  }

  // 30% des étudiants ont payé pour un cours premium
  const payingStudents = students.slice(0, Math.floor(students.length * 0.3));

  for (const student of payingStudents) {
    const course = premiumCourses[Math.floor(Math.random() * premiumCourses.length)];
    
    try {
      const payment = await Payment.create({
        idEtudiant: student.id,
        idCours: course._id.toString(),
        montant: course.price,
        devise: 'MAD',
        methodePaiement: ['credit_card', 'paypal', 'bank_transfer'][Math.floor(Math.random() * 3)],
        transactionId: `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        statut: 'completed',
        metadata: { paymentDate: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000) }
      });
      payments.push(payment);
    } catch (error) {
      // Ignorer les erreurs
    }
  }

  console.log(`  ✅ ${payments.length} paiements créés`);
  return payments;
};

/**
 * Fonction principale de seeding PostgreSQL
 */
const seedPostgres = async () => {
  console.log('📊 Seeding PostgreSQL...\n');

  // 1. Créer les utilisateurs
  console.log('👥 Création des utilisateurs...');
  const users = await seedUsers(50);

  // 2. Créer les étudiants
  console.log('\n🎓 Création des étudiants...');
  const students = await seedStudents(users);

  // 3. Créer les enseignants
  console.log('\n👨‍🏫 Création des enseignants...');
  const teachers = await seedTeachers(users);

  // Retourner les données pour les autres seeders
  return {
    users,
    students,
    teachers,
    enrollments: [], // Sera rempli après la création des cours
    grades: [], // Sera rempli après la création des examens
    payments: [] // Sera rempli après la création des cours
  };
};

module.exports = seedPostgres;

// Export des fonctions pour utilisation dans d'autres seeders
module.exports.seedEnrollments = seedEnrollments;
module.exports.seedGrades = seedGrades;
module.exports.seedPayments = seedPayments;

