const { getSession, runQuery } = require('../config/neo4j');

/**
 * Génère des relations dans Neo4j
 */
const seedNeo4j = async (postgresData) => {
  console.log('🕸️  Seeding Neo4j...\n');

  const session = getSession();

  try {
    // 1. Créer les nœuds utilisateurs
    console.log('👥 Création des nœuds utilisateurs...');
    for (const user of postgresData.users) {
      const query = `
        MERGE (u:User {id: $id})
        SET u.email = $email,
            u.firstName = $firstName,
            u.lastName = $lastName,
            u.role = $role
      `;
      await runQuery(query, {
        id: user.id.toString(),
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      });
    }
    console.log(`  ✅ ${postgresData.users.length} nœuds utilisateurs créés`);

    // 2. Créer des relations FOLLOWS (étudiants suivent des enseignants)
    console.log('\n🔗 Création des relations FOLLOWS...');
    const students = postgresData.users.filter(u => u.role === 'student');
    const teachers = postgresData.users.filter(u => u.role === 'teacher');
    
    let followsCount = 0;
    for (const student of students.slice(0, Math.floor(students.length * 0.4))) { // 40% des étudiants suivent des enseignants
      const followedTeachers = teachers
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 3) + 1); // 1-3 enseignants par étudiant
      
      for (const teacher of followedTeachers) {
        const query = `
          MATCH (s:User {id: $studentId})
          MATCH (t:User {id: $teacherId})
          MERGE (s)-[r:FOLLOWS]->(t)
          SET r.createdAt = datetime()
        `;
        await runQuery(query, {
          studentId: student.id.toString(),
          teacherId: teacher.id.toString()
        });
        followsCount++;
      }
    }
    console.log(`  ✅ ${followsCount} relations FOLLOWS créées`);

    // 3. Créer des relations ENROLLED_IN (étudiants inscrits aux cours)
    console.log('\n📚 Création des relations ENROLLED_IN...');
    let enrolledCount = 0;
    for (const enrollment of postgresData.enrollments) {
      // Vérifier que l'enrollment a les champs nécessaires
      const studentId = enrollment.id_etudiant || enrollment.studentId;
      const courseId = enrollment.id_cours || enrollment.courseId;
      const status = enrollment.statut || enrollment.status || 'actif';
      
      if (!studentId || !courseId) {
        continue; // Passer cet enrollment si les données sont invalides
      }
      
      const query = `
        MATCH (s:User {id: $studentId})
        MERGE (c:Course {id: $courseId})
        MERGE (s)-[r:ENROLLED_IN]->(c)
        SET r.enrollmentDate = datetime(),
            r.status = $status
      `;
      await runQuery(query, {
        studentId: studentId.toString(),
        courseId: courseId.toString(),
        status: status
      });
      enrolledCount++;
    }
    console.log(`  ✅ ${enrolledCount} relations ENROLLED_IN créées`);

    // 4. Créer des relations TEACHES (enseignants enseignent des cours)
    console.log('\n👨‍🏫 Création des relations TEACHES...');
    // Cette relation sera créée lors de la création des cours dans MongoDB
    // Pour l'instant, on peut créer des relations basées sur les données disponibles
    console.log(`  ℹ️  Relations TEACHES à créer lors de la création des cours`);

    // 5. Créer des relations SIMILAR_TO (cours similaires)
    console.log('\n🔗 Création des relations SIMILAR_TO...');
    // Cette relation nécessiterait les cours de MongoDB
    // On peut la créer plus tard si nécessaire
    console.log(`  ℹ️  Relations SIMILAR_TO à créer avec les données des cours`);

    // 6. Créer des relations RECOMMENDS (recommandations)
    console.log('\n⭐ Création des relations RECOMMENDS...');
    // Créer des recommandations basées sur les inscriptions
    let recommendsCount = 0;
    const enrolledStudents = new Map();
    for (const enrollment of postgresData.enrollments) {
      const courseId = enrollment.id_cours || enrollment.courseId;
      const studentId = enrollment.id_etudiant || enrollment.studentId;
      
      if (!courseId || !studentId) {
        continue; // Passer cet enrollment si les données sont invalides
      }
      
      if (!enrolledStudents.has(courseId.toString())) {
        enrolledStudents.set(courseId.toString(), []);
      }
      enrolledStudents.get(courseId.toString()).push(studentId.toString());
    }

    // Recommander des cours similaires aux étudiants
    for (const [courseId, studentIds] of enrolledStudents.entries()) {
      if (studentIds.length > 2) { // Si au moins 3 étudiants sont inscrits
        const similarCourses = Array.from(enrolledStudents.keys())
          .filter(id => id !== courseId)
          .slice(0, 2); // Recommander 2 cours similaires
        
        for (const studentId of studentIds.slice(0, Math.floor(studentIds.length * 0.3))) {
          for (const similarCourseId of similarCourses) {
            try {
              const query = `
                MATCH (s:User {id: $studentId})
                MERGE (c:Course {id: $courseId})
                MERGE (s)-[r:RECOMMENDS]->(c)
                SET r.score = $score,
                    r.createdAt = datetime()
              `;
              await runQuery(query, {
                studentId: studentId,
                courseId: similarCourseId,
                score: Math.random() * 0.3 + 0.7 // Score entre 0.7 et 1.0
              });
              recommendsCount++;
            } catch (error) {
              // Ignorer les erreurs de recommandation
            }
          }
        }
      }
    }
    console.log(`  ✅ ${recommendsCount} relations RECOMMENDS créées`);

    console.log('\n✅ Neo4j seedé avec succès');
  } catch (error) {
    console.error('❌ Erreur lors du seeding Neo4j:', error);
    throw error;
  } finally {
    await session.close();
  }
};

module.exports = seedNeo4j;

