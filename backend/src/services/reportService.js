// Vérifier les dépendances avant de les utiliser
let PDFDocument, ExcelJS;
try {
  PDFDocument = require('pdfkit');
  ExcelJS = require('exceljs');
} catch (error) {
  console.error('❌ Erreur lors du chargement des dépendances de rapport:', error.message);
  console.error('💡 Exécutez: npm install pdfkit exceljs');
  // Créer des stubs pour éviter les erreurs de chargement
  PDFDocument = class { constructor() { throw new Error('pdfkit non installé'); } };
  ExcelJS = class { constructor() { throw new Error('exceljs non installé'); } };
}

const fs = require('fs');
const path = require('path');
const User = require('../models/postgres/User');
const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const progressService = require('./progressService');

class ReportService {
  /**
   * Générer un rapport PDF global
   */
  async generateGlobalReportPDF(format = 'pdf') {
    try {
      // Récupérer les statistiques globales
      const users = await User.findAll({});
      const courses = await Course.find({});
      const exams = await Exam.find({});
      const enrollments = await Enrollment.findAll();
      const grades = await Grade.findAll();

      const stats = {
        totalUsers: users.length,
        totalStudents: users.filter(u => u.role === 'student').length,
        totalTeachers: users.filter(u => u.role === 'teacher').length,
        totalAdmins: users.filter(u => u.role === 'admin').length,
        totalCourses: courses.length,
        publishedCourses: courses.filter(c => c.isPublished).length,
        totalExams: exams.length,
        totalEnrollments: enrollments.length,
        totalGrades: grades.length,
        averageGrade: grades.length > 0
          ? grades.reduce((sum, g) => sum + (g.pourcentage || 0), 0) / grades.length
          : 0
      };

      if (format === 'pdf') {
        return await this.generatePDFReport(stats, users, courses, exams, enrollments, grades);
      } else {
        return await this.generateExcelReport(stats, users, courses, exams, enrollments, grades);
      }
    } catch (error) {
      console.error('Erreur lors de la génération du rapport:', error);
      throw error;
    }
  }

  /**
   * Générer un rapport PDF
   */
  async generatePDFReport(stats, users, courses, exams, enrollments, grades) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const filename = `rapport-global-${Date.now()}.pdf`;
        const filepath = path.join(__dirname, '../../uploads/reports', filename);
        
        // Créer le dossier s'il n'existe pas
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }

        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        // En-tête
        doc.fontSize(20).text('Rapport Global - Cipher Pol', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' });
        doc.moveDown(2);

        // Statistiques générales
        doc.fontSize(16).text('Statistiques Générales', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Total d'utilisateurs: ${stats.totalUsers}`);
        doc.text(`  - Étudiants: ${stats.totalStudents}`);
        doc.text(`  - Enseignants: ${stats.totalTeachers}`);
        doc.text(`  - Administrateurs: ${stats.totalAdmins}`);
        doc.moveDown();
        doc.text(`Total de cours: ${stats.totalCourses}`);
        doc.text(`  - Cours publiés: ${stats.publishedCourses}`);
        doc.text(`  - Cours en brouillon: ${stats.totalCourses - stats.publishedCourses}`);
        doc.moveDown();
        doc.text(`Total d'examens: ${stats.totalExams}`);
        doc.text(`Total d'inscriptions: ${stats.totalEnrollments}`);
        doc.text(`Total de notes: ${stats.totalGrades}`);
        doc.text(`Moyenne générale: ${stats.averageGrade.toFixed(2)}%`);
        doc.moveDown(2);

        // Répartition par catégorie de cours
        const categories = {};
        courses.forEach(course => {
          categories[course.category] = (categories[course.category] || 0) + 1;
        });

        if (Object.keys(categories).length > 0) {
          doc.fontSize(16).text('Répartition par Catégorie', { underline: true });
          doc.moveDown();
          doc.fontSize(12);
          Object.entries(categories).forEach(([category, count]) => {
            doc.text(`${category}: ${count} cours`);
          });
          doc.moveDown(2);
        }

        // Top 5 cours les plus populaires
        const courseEnrollments = {};
        enrollments.forEach(enrollment => {
          const courseId = enrollment.id_cours;
          courseEnrollments[courseId] = (courseEnrollments[courseId] || 0) + 1;
        });

        const topCourses = Object.entries(courseEnrollments)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);

        if (topCourses.length > 0) {
          doc.fontSize(16).text('Top 5 Cours les Plus Populaires', { underline: true });
          doc.moveDown();
          doc.fontSize(12);
          for (const [courseId, count] of topCourses) {
            const course = courses.find(c => c._id.toString() === courseId);
            if (course) {
              doc.text(`${course.title}: ${count} inscriptions`);
            }
          }
        }

        doc.end();

        stream.on('finish', () => {
          resolve({
            filename,
            filepath,
            url: `/uploads/reports/${filename}`
          });
        });

        stream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Générer un rapport Excel
   */
  async generateExcelReport(stats, users, courses, exams, enrollments, grades) {
    try {
      const workbook = new ExcelJS.Workbook();
      const filename = `rapport-global-${Date.now()}.xlsx`;
      const filepath = path.join(__dirname, '../../uploads/reports', filename);
      
      // Créer le dossier s'il n'existe pas
      const dir = path.dirname(filepath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Feuille 1: Statistiques générales
      const statsSheet = workbook.addWorksheet('Statistiques');
      statsSheet.columns = [
        { header: 'Indicateur', key: 'indicator', width: 30 },
        { header: 'Valeur', key: 'value', width: 20 }
      ];
      
      statsSheet.addRow({ indicator: 'Total d\'utilisateurs', value: stats.totalUsers });
      statsSheet.addRow({ indicator: '  - Étudiants', value: stats.totalStudents });
      statsSheet.addRow({ indicator: '  - Enseignants', value: stats.totalTeachers });
      statsSheet.addRow({ indicator: '  - Administrateurs', value: stats.totalAdmins });
      statsSheet.addRow({ indicator: 'Total de cours', value: stats.totalCourses });
      statsSheet.addRow({ indicator: '  - Cours publiés', value: stats.publishedCourses });
      statsSheet.addRow({ indicator: 'Total d\'examens', value: stats.totalExams });
      statsSheet.addRow({ indicator: 'Total d\'inscriptions', value: stats.totalEnrollments });
      statsSheet.addRow({ indicator: 'Total de notes', value: stats.totalGrades });
      statsSheet.addRow({ indicator: 'Moyenne générale', value: `${stats.averageGrade.toFixed(2)}%` });

      // Feuille 2: Utilisateurs
      const usersSheet = workbook.addWorksheet('Utilisateurs');
      usersSheet.columns = [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'Nom', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Rôle', key: 'role', width: 15 },
        { header: 'Statut', key: 'status', width: 15 },
        { header: 'Date création', key: 'created', width: 20 }
      ];

      users.forEach(user => {
        usersSheet.addRow({
          id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          role: user.role === 'student' ? 'Étudiant' : user.role === 'teacher' ? 'Enseignant' : 'Admin',
          status: user.is_active ? 'Actif' : 'Inactif',
          created: new Date(user.created_at).toLocaleDateString('fr-FR')
        });
      });

      // Feuille 3: Cours
      const coursesSheet = workbook.addWorksheet('Cours');
      coursesSheet.columns = [
        { header: 'Titre', key: 'title', width: 40 },
        { header: 'Catégorie', key: 'category', width: 20 },
        { header: 'Niveau', key: 'level', width: 15 },
        { header: 'Statut', key: 'status', width: 15 },
        { header: 'Inscriptions', key: 'enrollments', width: 15 }
      ];

      courses.forEach(course => {
        const courseEnrollments = enrollments.filter(e => e.id_cours === course._id.toString()).length;
        coursesSheet.addRow({
          title: course.title,
          category: course.category,
          level: course.level,
          status: course.isPublished ? 'Publié' : 'Brouillon',
          enrollments: courseEnrollments
        });
      });

      // Feuille 4: Notes
      if (grades.length > 0) {
        const gradesSheet = workbook.addWorksheet('Notes');
        gradesSheet.columns = [
          { header: 'Étudiant ID', key: 'studentId', width: 15 },
          { header: 'Cours ID', key: 'courseId', width: 15 },
          { header: 'Examen ID', key: 'examId', width: 15 },
          { header: 'Score', key: 'score', width: 10 },
          { header: 'Max Score', key: 'maxScore', width: 12 },
          { header: 'Pourcentage', key: 'percentage', width: 15 },
          { header: 'Date', key: 'date', width: 20 }
        ];

        grades.forEach(grade => {
          gradesSheet.addRow({
            studentId: grade.id_etudiant,
            courseId: grade.id_cours,
            examId: grade.id_examen,
            score: grade.score,
            maxScore: grade.score_max,
            percentage: `${grade.pourcentage?.toFixed(2) || 0}%`,
            date: grade.date_examen ? new Date(grade.date_examen).toLocaleDateString('fr-FR') : 'N/A'
          });
        });
      }

      await workbook.xlsx.writeFile(filepath);

      return {
        filename,
        filepath,
        url: `/uploads/reports/${filename}`
      };
    } catch (error) {
      console.error('Erreur lors de la génération du rapport Excel:', error);
      throw error;
    }
  }

  /**
   * Générer un rapport de progression pour un étudiant
   */
  async generateStudentProgressReport(studentId, format = 'pdf') {
    try {
      const student = await User.findById(studentId);
      if (!student || student.role !== 'student') {
        throw new Error('Étudiant non trouvé');
      }

      const progress = await progressService.getStudentOverallProgress(studentId);
      const grades = await Grade.findByStudent(studentId);

      if (format === 'pdf') {
        return await this.generateStudentProgressPDF(student, progress, grades);
      } else {
        return await this.generateStudentProgressExcel(student, progress, grades);
      }
    } catch (error) {
      console.error('Erreur lors de la génération du rapport de progression:', error);
      throw error;
    }
  }

  async generateStudentProgressPDF(student, progress, grades) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const filename = `rapport-progression-${student.id}-${Date.now()}.pdf`;
        const filepath = path.join(__dirname, '../../uploads/reports', filename);
        
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }

        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        // En-tête
        doc.fontSize(20).text('Rapport de Progression', { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(`${student.first_name} ${student.last_name}`, { align: 'center' });
        doc.fontSize(12).text(`Email: ${student.email}`, { align: 'center' });
        doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' });
        doc.moveDown(2);

        // Statistiques
        doc.fontSize(16).text('Statistiques Globales', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Cours inscrits: ${progress.totalCourses}`);
        doc.text(`Cours complétés: ${progress.completedCourses}`);
        doc.text(`Cours actifs: ${progress.activeCourses}`);
        doc.text(`Progression globale: ${progress.overallProgress}%`);
        doc.text(`Moyenne générale: ${progress.overallAverage.toFixed(2)}%`);
        doc.text(`Total de notes: ${progress.totalGrades}`);
        doc.moveDown(2);

        // Progression par cours
        if (progress.courses && progress.courses.length > 0) {
          doc.fontSize(16).text('Progression par Cours', { underline: true });
          doc.moveDown();
          doc.fontSize(12);
          progress.courses.forEach(course => {
            doc.text(`${course.title}: ${course.progress || 0}% ${course.completed ? '(Complété)' : ''}`);
          });
          doc.moveDown(2);
        }

        // Notes récentes
        if (grades.length > 0) {
          doc.fontSize(16).text('Notes Récentes', { underline: true });
          doc.moveDown();
          doc.fontSize(12);
          grades.slice(0, 10).forEach(grade => {
            doc.text(`Examen: ${grade.pourcentage?.toFixed(2) || 0}%`);
          });
        }

        doc.end();

        stream.on('finish', () => {
          resolve({
            filename,
            filepath,
            url: `/uploads/reports/${filename}`
          });
        });

        stream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  async generateStudentProgressExcel(student, progress, grades) {
    try {
      const workbook = new ExcelJS.Workbook();
      const filename = `rapport-progression-${student.id}-${Date.now()}.xlsx`;
      const filepath = path.join(__dirname, '../../uploads/reports', filename);
      
      const dir = path.dirname(filepath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Feuille Statistiques
      const statsSheet = workbook.addWorksheet('Statistiques');
      statsSheet.columns = [
        { header: 'Indicateur', key: 'indicator', width: 30 },
        { header: 'Valeur', key: 'value', width: 20 }
      ];
      
      statsSheet.addRow({ indicator: 'Nom', value: `${student.first_name} ${student.last_name}` });
      statsSheet.addRow({ indicator: 'Email', value: student.email });
      statsSheet.addRow({ indicator: 'Cours inscrits', value: progress.totalCourses });
      statsSheet.addRow({ indicator: 'Cours complétés', value: progress.completedCourses });
      statsSheet.addRow({ indicator: 'Cours actifs', value: progress.activeCourses });
      statsSheet.addRow({ indicator: 'Progression globale', value: `${progress.overallProgress}%` });
      statsSheet.addRow({ indicator: 'Moyenne générale', value: `${progress.overallAverage.toFixed(2)}%` });

      // Feuille Progression par cours
      if (progress.courses && progress.courses.length > 0) {
        const coursesSheet = workbook.addWorksheet('Progression par Cours');
        coursesSheet.columns = [
          { header: 'Cours', key: 'title', width: 40 },
          { header: 'Catégorie', key: 'category', width: 20 },
          { header: 'Niveau', key: 'level', width: 15 },
          { header: 'Progression', key: 'progress', width: 15 },
          { header: 'Statut', key: 'status', width: 15 }
        ];

        progress.courses.forEach(course => {
          coursesSheet.addRow({
            title: course.title,
            category: course.category,
            level: course.level,
            progress: `${course.progress || 0}%`,
            status: course.completed ? 'Complété' : 'En cours'
          });
        });
      }

      // Feuille Notes
      if (grades.length > 0) {
        const gradesSheet = workbook.addWorksheet('Notes');
        gradesSheet.columns = [
          { header: 'Cours', key: 'course', width: 30 },
          { header: 'Examen', key: 'exam', width: 30 },
          { header: 'Score', key: 'score', width: 10 },
          { header: 'Pourcentage', key: 'percentage', width: 15 },
          { header: 'Date', key: 'date', width: 20 }
        ];

        grades.forEach(grade => {
          gradesSheet.addRow({
            course: grade.courseTitle || 'N/A',
            exam: grade.examTitle || 'N/A',
            score: grade.score || 0,
            percentage: `${grade.pourcentage?.toFixed(2) || 0}%`,
            date: grade.dateExamen ? new Date(grade.dateExamen).toLocaleDateString('fr-FR') : 'N/A'
          });
        });
      }

      await workbook.xlsx.writeFile(filepath);

      return {
        filename,
        filepath,
        url: `/uploads/reports/${filename}`
      };
    } catch (error) {
      console.error('Erreur lors de la génération du rapport Excel:', error);
      throw error;
    }
  }
}

module.exports = new ReportService();

