/**
 * Script de vérification de toutes les routes API
 * Vérifie que toutes les routes sont correctement définies
 */

const express = require('express');
const app = express();

// Charger toutes les routes
const routes = [
  { path: './src/routes/auth.routes', url: '/api/auth', name: 'auth' },
  { path: './src/routes/user.routes', url: '/api/users', name: 'users' },
  { path: './src/routes/course.routes', url: '/api/courses', name: 'courses' },
  { path: './src/routes/exam.routes', url: '/api/exams', name: 'exams' },
  { path: './src/routes/grade.routes', url: '/api/grades', name: 'grades' },
  { path: './src/routes/message.routes', url: '/api/messages', name: 'messages' },
  { path: './src/routes/forum.routes', url: '/api/forum', name: 'forum' },
  { path: './src/routes/payment.routes', url: '/api/payments', name: 'payments' },
  { path: './src/routes/notification.routes', url: '/api/notifications', name: 'notifications' },
  { path: './src/routes/search.routes', url: '/api/search', name: 'search' },
  { path: './src/routes/sync.routes', url: '/api/sync', name: 'sync' },
  { path: './src/routes/analytics.routes', url: '/api/analytics', name: 'analytics' },
  { path: './src/routes/module.routes', url: '/api', name: 'modules' },
  { path: './src/routes/certificate.routes', url: '/api/certificates', name: 'certificates' },
  { path: './src/routes/note.routes', url: '/api/notes', name: 'notes' },
  { path: './src/routes/learningPath.routes', url: '/api/learning-paths', name: 'learning-paths' },
  { path: './src/routes/specialization.routes', url: '/api/specializations', name: 'specializations' },
  { path: './src/routes/quiz.routes', url: '/api/quizzes', name: 'quizzes' },
  { path: './src/routes/lessonDiscussion.routes', url: '/api/discussions', name: 'discussions' }
];

console.log('🔍 Vérification des routes...\n');

let loaded = 0;
let failed = 0;

routes.forEach(({ path, url, name }) => {
  try {
    const route = require(path);
    if (route) {
      console.log(`✅ ${name.padEnd(20)} → ${url}`);
      loaded++;
    } else {
      console.log(`❌ ${name.padEnd(20)} → NON CHARGÉ`);
      failed++;
    }
  } catch (error) {
    console.log(`❌ ${name.padEnd(20)} → ERREUR: ${error.message}`);
    failed++;
  }
});

console.log(`\n📊 Résultat: ${loaded} routes chargées, ${failed} erreurs`);

if (failed === 0) {
  console.log('✅ Toutes les routes sont correctement configurées !');
  process.exit(0);
} else {
  console.log('⚠️  Certaines routes ont des problèmes');
  process.exit(1);
}

