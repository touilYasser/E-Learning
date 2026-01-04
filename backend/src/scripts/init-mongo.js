// MongoDB Initialization Script
// This script sets up indexes and basic configuration

const mongoose = require('mongoose');
require('dotenv').config();

const initMongoDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB for initialization');

    const db = mongoose.connection.db;

    // Create indexes for collections
    const collections = [
      'courses',
      'exams',
      'submissions',
      'forum_posts',
      'conversations',
      'messages',
      'notifications'
    ];

    for (const collectionName of collections) {
      try {
        const collection = db.collection(collectionName);
        
        // Example indexes - adjust based on your needs
        if (collectionName === 'courses') {
          await collection.createIndex({ slug: 1 }, { unique: true });
          await collection.createIndex({ teacherId: 1 });
          await collection.createIndex({ isPublished: 1 });
        } else if (collectionName === 'exams') {
          await collection.createIndex({ courseId: 1 });
          await collection.createIndex({ createdBy: 1 });
          await collection.createIndex({ isPublished: 1 });
        } else if (collectionName === 'submissions') {
          await collection.createIndex({ examId: 1, studentId: 1 });
          await collection.createIndex({ studentId: 1 });
        } else if (collectionName === 'notifications') {
          await collection.createIndex({ userId: 1, isRead: 1, createdAt: -1 });
          await collection.createIndex({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // TTL: 30 days
        }

        console.log(`✅ Indexes created for ${collectionName}`);
      } catch (error) {
        console.error(`❌ Error creating indexes for ${collectionName}:`, error.message);
      }
    }

    console.log('✅ MongoDB initialization completed');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing MongoDB:', error);
    process.exit(1);
  }
};

initMongoDB();

