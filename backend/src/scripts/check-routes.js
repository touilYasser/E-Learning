require('dotenv').config();
const fs = require('fs');
const path = require('path');

/**
 * Script pour vérifier toutes les routes et identifier les problèmes
 */
function checkRoutes() {
  console.log('🔍 Analyse des routes...\n');

  const backendRoutesDir = path.join(__dirname, '../routes');
  const frontendPagesDir = path.join(__dirname, '../../../frontend/src/pages');
  const frontendAppFile = path.join(__dirname, '../../../frontend/src/App.jsx');

  // Vérifier les routes backend
  console.log('📡 Routes Backend:');
  const backendRoutes = [
    'auth.routes.js',
    'user.routes.js',
    'course.routes.js',
    'exam.routes.js',
    'grade.routes.js',
    'message.routes.js',
    'forum.routes.js',
    'payment.routes.js',
    'notification.routes.js',
    'search.routes.js',
    'sync.routes.js',
    'analytics.routes.js',
    'module.routes.js',
    'certificate.routes.js',
    'note.routes.js',
    'learningPath.routes.js',
    'specialization.routes.js',
    'quiz.routes.js',
    'lessonDiscussion.routes.js'
  ];

  const missingBackendRoutes = [];
  backendRoutes.forEach(route => {
    const routePath = path.join(backendRoutesDir, route);
    if (fs.existsSync(routePath)) {
      console.log(`  ✅ ${route}`);
    } else {
      console.log(`  ❌ ${route} - MANQUANT`);
      missingBackendRoutes.push(route);
    }
  });

  // Vérifier les pages frontend
  console.log('\n📄 Pages Frontend:');
  const frontendPages = [
    'Home.jsx',
    'Login.jsx',
    'Register.jsx',
    'Dashboard.jsx',
    'Courses.jsx',
    'CourseDetail.jsx',
    'CreateCourse.jsx',
    'CourseModules.jsx',
    'Exams.jsx',
    'ExamDetail.jsx',
    'ExamEdit.jsx',
    'ExamResults.jsx',
    'Grades.jsx',
    'Messages.jsx',
    'Forum.jsx',
    'Profile.jsx',
    'Users.jsx',
    'Settings.jsx',
    'Certificates.jsx',
    'LearningPaths.jsx',
    'Specializations.jsx',
    'NotFound.jsx'
  ];

  const missingFrontendPages = [];
  frontendPages.forEach(page => {
    const pagePath = path.join(frontendPagesDir, page);
    if (fs.existsSync(pagePath)) {
      console.log(`  ✅ ${page}`);
    } else {
      console.log(`  ❌ ${page} - MANQUANT`);
      missingFrontendPages.push(page);
    }
  });

  // Vérifier les routes dans App.jsx
  console.log('\n🛣️  Routes dans App.jsx:');
  if (fs.existsSync(frontendAppFile)) {
    const appContent = fs.readFileSync(frontendAppFile, 'utf8');
    const routes = [
      '/',
      '/login',
      '/register',
      '/dashboard',
      '/courses',
      '/courses/create',
      '/courses/:id',
      '/courses/:id/learn',
      '/exams',
      '/exams/:id',
      '/exams/:id/edit',
      '/exams/:id/results',
      '/grades',
      '/messages',
      '/forum',
      '/profile',
      '/users',
      '/settings',
      '/certificates',
      '/learning-paths',
      '/specializations',
      '/404'
    ];

    routes.forEach(route => {
      if (appContent.includes(`path="${route}"`) || appContent.includes(`path='${route}'`)) {
        console.log(`  ✅ ${route}`);
      } else {
        console.log(`  ❌ ${route} - MANQUANT dans App.jsx`);
      }
    });

    // Vérifier si /exams/create existe
    if (!appContent.includes('/exams/create')) {
      console.log(`  ⚠️  /exams/create - MANQUANT (utilisé dans Exams.jsx)`);
    }
  }

  // Résumé
  console.log('\n📊 Résumé:');
  console.log(`  Routes backend manquantes: ${missingBackendRoutes.length}`);
  console.log(`  Pages frontend manquantes: ${missingFrontendPages.length}`);
  
  if (missingBackendRoutes.length > 0 || missingFrontendPages.length > 0) {
    console.log('\n⚠️  Problèmes détectés!');
    process.exit(1);
  } else {
    console.log('\n✅ Toutes les routes sont présentes!');
    process.exit(0);
  }
}

checkRoutes();

