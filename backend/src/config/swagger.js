const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Cipher Pol E-Learning API',
      version: '1.0.0',
      description: 'API REST pour la plateforme e-learning Cipher Pol avec architecture polyglotte (PostgreSQL, MongoDB, Neo4j, Redis)',
      contact: {
        name: 'Cipher Pol Team',
        email: 'support@cipherpol.com'
      },
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC'
      }
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}/api`,
        description: 'Serveur de développement'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['admin', 'teacher', 'student'] },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            avatarUrl: { type: 'string', nullable: true },
            isActive: { type: 'boolean' }
          }
        },
        Course: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string' },
            slug: { type: 'string' },
            description: { type: 'string' },
            teacherId: { type: 'string' },
            category: { type: 'string' },
            level: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
            isPremium: { type: 'boolean' },
            price: { type: 'number' },
            isPublished: { type: 'boolean' }
          }
        },
        Exam: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            courseId: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            duration: { type: 'integer' },
            passingScore: { type: 'number' },
            isPublished: { type: 'boolean' }
          }
        },
        Grade: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            idEtudiant: { type: 'integer' },
            idExamen: { type: 'string' },
            idCours: { type: 'string' },
            score: { type: 'number' },
            maxScore: { type: 'number' },
            pourcentage: { type: 'number' },
            dateExamen: { type: 'string', format: 'date' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' }
          }
        }
      }
    },
    tags: [
      { name: 'Authentication', description: 'Endpoints d\'authentification' },
      { name: 'Users', description: 'Gestion des utilisateurs' },
      { name: 'Courses', description: 'Gestion des cours' },
      { name: 'Exams', description: 'Gestion des examens' },
      { name: 'Grades', description: 'Gestion des notes' },
      { name: 'Messages', description: 'Messagerie' },
      { name: 'Forum', description: 'Forum de discussion' },
      { name: 'Payments', description: 'Gestion des paiements' },
      { name: 'Notifications', description: 'Notifications' }
    ]
  },
  apis: [
    './src/routes/*.js',
    './src/controllers/*.js',
    './server.js'
  ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;

