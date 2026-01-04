const { runQuery } = require('../../config/neo4j');
const Course = require('../../models/Course');
const redis = require('../../config/redis');

/**
 * Event handlers for grade-related events
 */

/**
 * Handle grade.created event
 * - Create Neo4j validation relationship
 * - Update MongoDB course stats
 * - Invalidate cache
 */
async function handleGradeCreated(data) {
  const { studentId, courseId, examId, score, maxScore, percentage } = data;

  try {
    // Create validation relationship in Neo4j
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
        MERGE (s)-[r:A_VALIDE {
          note: $score,
          maxNote: $maxScore,
          pourcentage: $percentage,
          date: date()
        }]->(c)
        RETURN r
      `, {
        studentId: studentId ? studentId.toString() : '',
        courseId,
        score: parseFloat(score || 0),
        maxScore: parseFloat(maxScore || 20),
        percentage: parseFloat(percentage || 0)
      });

      console.log(`✅ Neo4j: Validation relationship created for student ${studentId} -> course ${courseId}`);
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in grade.created handler:', neo4jError.message);
    }

    // Update MongoDB course stats
    try {
      const course = await Course.findById(courseId);
      if (course) {
        const stats = course.stats || {};
        const newNbValidations = (stats.nbValidations || 0) + 1;
        const newTotalRatings = (stats.totalRatings || 0) + 1;
        
        // Calculate new average (simplified)
        const currentAvg = stats.averageRating || 0;
        const newAvg = ((currentAvg * (newTotalRatings - 1)) + (percentage / 20)) / newTotalRatings;

        // Update last notes (keep last 10)
        const dernieresNotes = stats.dernieresNotes || [];
        dernieresNotes.push(parseFloat(score));
        if (dernieresNotes.length > 10) {
          dernieresNotes.shift();
        }

        // Calculate success rate (simplified: > 10/20 = success)
        const successCount = dernieresNotes.filter(note => note >= 10).length;
        const tauxReussite = dernieresNotes.length > 0 
          ? (successCount / dernieresNotes.length) * 100 
          : 0;

        await Course.findByIdAndUpdate(courseId, {
          $set: {
            'stats.nbValidations': newNbValidations,
            'stats.totalRatings': newTotalRatings,
            'stats.averageRating': Math.min(5, Math.max(0, newAvg)),
            'stats.dernieresNotes': dernieresNotes,
            'stats.tauxReussite': tauxReussite
          }
        });
      }
    } catch (mongoError) {
      console.warn('⚠️  MongoDB error in grade.created handler:', mongoError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await Promise.all([
            redis.del(`student:${studentId}:grades`),
            redis.del(`student:${studentId}:dashboard`),
            redis.del(`course:${courseId}:stats`),
            redis.del(`course:${courseId}:grades`),
            redis.del(`recommendations:${studentId}`)
          ]);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }

    console.log(`✅ Grade synchronized across databases`);
  } catch (error) {
    console.error('❌ Error handling grade.created:', error);
    // Don't throw - eventual consistency
  }
}

/**
 * Handle grade.updated event
 */
async function handleGradeUpdated(data) {
  const { studentId, courseId, score, maxScore, percentage } = data;

  try {
    // Update Neo4j relationship
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[r:A_VALIDE]->(c:Cours {id: $courseId})
        SET r.note = $score,
            r.maxNote = $maxScore,
            r.pourcentage = $percentage
      `, {
        studentId: studentId ? studentId.toString() : '',
        courseId,
        score: parseFloat(score || 0),
        maxScore: parseFloat(maxScore || 20),
        percentage: parseFloat(percentage || 0)
      });
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in grade.updated handler:', neo4jError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await Promise.all([
            redis.del(`student:${studentId}:grades`),
            redis.del(`student:${studentId}:dashboard`),
            redis.del(`course:${courseId}:stats`)
          ]);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling grade.updated:', error);
  }
}

module.exports = {
  handleGradeCreated,
  handleGradeUpdated
};

