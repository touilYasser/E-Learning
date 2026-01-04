require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const Certificate = require('../models/Certificate');
const Submission = require('../models/Submission');
const User = require('../models/postgres/User');
const Module = require('../models/Module');
const LessonProgress = require('../models/LessonProgress');

/**
 * Script pour corriger toutes les statistiques et les rendre logiques
 */
async function fixStatistics() {
  try {
    console.log('📊 Correction des statistiques...\n');
    await connectAllDBs();

    // 1. Corriger les statistiques des cours
    console.log('📚 1. Correction des statistiques des cours...');
    const courses = await Course.find({});
    let coursesFixed = 0;

    for (const course of courses) {
      let updated = false;

      // Compter les inscriptions réelles (tous les statuts pour les statistiques)
      const allEnrollments = await Enrollment.findAll();
      const courseEnrollments = allEnrollments.filter(e => e.id_cours === course._id.toString());
      const realEnrollments = courseEnrollments.length;

      // Compter les certificats réels
      const certificates = await Certificate.find({ courseId: course._id });
      const realCertificates = certificates.length;

      // Compter les notes réelles pour ce cours
      const courseGrades = await Grade.findAll({ idCours: course._id.toString() });
      const realGrades = courseGrades.length;

      // Mettre à jour les statistiques si nécessaire
      if (course.stats.totalEnrollments !== realEnrollments) {
        course.stats.totalEnrollments = realEnrollments;
        updated = true;
      }

      if (course.stats.nbValidations !== realCertificates) {
        course.stats.nbValidations = realCertificates;
        updated = true;
      }

      // averageRating est pour les évaluations (1-5), pas pour les notes
      // On ne modifie pas averageRating ici car c'est pour les évaluations des étudiants
      // On peut calculer la moyenne des notes mais la stocker ailleurs si nécessaire

      // Mettre à jour enrolledStudents
      const enrolledStudentIds = courseEnrollments.map(e => e.id_etudiant.toString());
      if (JSON.stringify((course.enrolledStudents || []).sort()) !== JSON.stringify(enrolledStudentIds.sort())) {
        course.enrolledStudents = enrolledStudentIds;
        updated = true;
      }

      if (updated) {
        await course.save();
        coursesFixed++;
      }
    }
    console.log(`   ✅ ${coursesFixed} cours corrigés\n`);

    // 2. Corriger les statistiques des examens
    console.log('📝 2. Correction des statistiques des examens...');
    const exams = await Exam.find({});
    let examsFixed = 0;

    for (const exam of exams) {
      let updated = false;

      // Compter les soumissions réelles
      const submissions = await Submission.find({ examId: exam._id });
      const realSubmissions = submissions.length;

      // Compter les notes réelles
      const examGrades = await Grade.findByExam(exam._id.toString());
      const realGrades = examGrades.length;

      // Calculer les statistiques
      const passedSubmissions = submissions.filter(s => s.passed).length;
      const averageScore = submissions.length > 0
        ? submissions.reduce((sum, s) => sum + (s.percentage || 0), 0) / submissions.length
        : 0;

      // Mettre à jour les statistiques
      if (!exam.stats) {
        exam.stats = {};
      }

      if (exam.stats.totalSubmissions !== realSubmissions) {
        exam.stats.totalSubmissions = realSubmissions;
        updated = true;
      }

      if (exam.stats.totalGrades !== realGrades) {
        exam.stats.totalGrades = realGrades;
        updated = true;
      }

      if (exam.stats.passedSubmissions !== passedSubmissions) {
        exam.stats.passedSubmissions = passedSubmissions;
        updated = true;
      }

      if (exam.stats.averageScore !== averageScore) {
        exam.stats.averageScore = Math.round(averageScore * 100) / 100;
        updated = true;
      }

      // Calculer le taux de réussite
      const passRate = realSubmissions > 0 ? (passedSubmissions / realSubmissions) * 100 : 0;
      if (exam.stats.passRate !== passRate) {
        exam.stats.passRate = Math.round(passRate * 100) / 100;
        updated = true;
      }

      if (updated) {
        await exam.save();
        examsFixed++;
      }
    }
    console.log(`   ✅ ${examsFixed} examens corrigés\n`);

    // 3. Vérifier la cohérence des données pour chaque étudiant
    console.log('👥 3. Vérification de la cohérence des données par étudiant...');
    const allUsers = await User.findAll();
    const students = allUsers.filter(u => u.role === 'student');
    let studentsChecked = 0;
    let inconsistenciesFound = 0;

    for (const student of students) {
      // Vérifier les inscriptions
      const enrollments = await Enrollment.findByStudent(student.id);
      const enrollmentCount = enrollments.length;

      // Vérifier les notes
      const grades = await Grade.findByStudent(student.id);
      const gradeCount = grades.length;

      // Vérifier les certificats
      const certificates = await Certificate.find({ studentId: student.id.toString() });
      const certificateCount = certificates.length;

      // Vérifier la cohérence : si l'étudiant a des notes, il devrait être inscrit au cours
      for (const grade of grades) {
        if (grade.id_cours) {
          const enrollment = await Enrollment.findByStudentAndCourse(student.id, grade.id_cours);
          if (!enrollment) {
            console.log(`   ⚠️  Étudiant ${student.id} a une note pour le cours ${grade.id_cours} mais n'est pas inscrit`);
            inconsistenciesFound++;
          }
        }
      }

      // Vérifier la cohérence : si l'étudiant a un certificat, il devrait être inscrit au cours
      for (const cert of certificates) {
        const enrollment = await Enrollment.findByStudentAndCourse(student.id, cert.courseId.toString());
        if (!enrollment) {
          console.log(`   ⚠️  Étudiant ${student.id} a un certificat pour le cours ${cert.courseId} mais n'est pas inscrit`);
          inconsistenciesFound++;
        }
      }

      studentsChecked++;
    }
    console.log(`   ✅ ${studentsChecked} étudiants vérifiés, ${inconsistenciesFound} incohérences trouvées\n`);

    // 4. Vérifier la cohérence des données pour chaque enseignant
    console.log('👨‍🏫 4. Vérification de la cohérence des données par enseignant...');
    const teachers = allUsers.filter(u => u.role === 'teacher');
    let teachersChecked = 0;

    for (const teacher of teachers) {
      const teacherIdStr = String(teacher.id);
      const teacherIdNum = parseInt(teacher.id);

      // Compter les cours réels
      const courses = await Course.find({
        $or: [
          { teacherId: teacherIdStr },
          { teacherId: teacherIdNum }
        ]
      });

      // Compter les examens réels
      const exams = await Exam.find({
        $or: [
          { createdBy: teacherIdStr },
          { createdBy: teacherIdNum }
        ]
      });

      // Compter les étudiants réels (inscrits aux cours de l'enseignant)
      const courseIds = courses.map(c => c._id.toString());
      const enrollments = await Enrollment.findAll();
      const myEnrollments = enrollments.filter(e => courseIds.includes(e.id_cours));
      const uniqueStudents = [...new Set(myEnrollments.map(e => e.id_etudiant))];

      teachersChecked++;
    }
    console.log(`   ✅ ${teachersChecked} enseignants vérifiés\n`);

    // 5. Résumé des statistiques globales
    console.log('📈 5. Statistiques globales:');
    const totalCourses = await Course.countDocuments({ isPublished: true });
    const totalExams = await Exam.countDocuments({ isPublished: true });
    const totalEnrollments = await Enrollment.count();
    const totalGradesCount = await Grade.count();
    const totalGrades = totalGradesCount;
    const totalCertificates = await Certificate.countDocuments();
    const totalStudents = await User.countByRole('student');
    const totalTeachers = await User.countByRole('teacher');

    console.log(`   📚 Cours publiés: ${totalCourses}`);
    console.log(`   📝 Examens publiés: ${totalExams}`);
    console.log(`   👥 Inscriptions: ${totalEnrollments}`);
    console.log(`   📊 Notes: ${totalGrades}`);
    console.log(`   🎓 Certificats: ${totalCertificates}`);
    console.log(`   👨‍🎓 Étudiants: ${totalStudents}`);
    console.log(`   👨‍🏫 Enseignants: ${totalTeachers}\n`);

    console.log('🎉 Correction des statistiques terminée!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  fixStatistics();
}

module.exports = fixStatistics;

