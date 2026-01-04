const mongoose = require('mongoose');

const connectMongoDB = async (options = {}) => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Mongoose 6+ handles these automatically
    });

    // Logs silencieux sauf si VERBOSE
    if (process.env.VERBOSE === 'true') {
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      console.log(`📊 Database: ${conn.connection.name}`);
    }
    
    return conn;
  } catch (error) {
    console.error(`❌ Error connecting to MongoDB: ${error.message}`);
    if (options.exitOnError !== false) {
      process.exit(1);
    }
    throw error;
  }
};

// Handle connection events (silencieux sauf erreurs)
mongoose.connection.on('connected', () => {
  // Silencieux
});

mongoose.connection.on('error', (err) => {
  if (process.env.VERBOSE === 'true') {
    console.error(`❌ Mongoose error: ${err}`);
  }
});

mongoose.connection.on('disconnected', () => {
  // Silencieux
});

// Graceful shutdown (silencieux)
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});

module.exports = { connectMongoDB, mongoose };

