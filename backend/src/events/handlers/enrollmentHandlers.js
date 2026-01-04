const { runQuery } = require('../../config/neo4j');
const Course = require('../../models/Course');
const redis = require('../../config/redis');

/**
 * Event handlers for enrollment-related events
 */

/**
 * Handle enrollment.created event
 * - Create Neo4j relationship
 * - Update MongoDB stats
 * - Invalidate cache
 */
async function handleEnrollmentCreated(data) {
  const { studentId, courseId, enrollmentId } = data;

  try {
    // Create Neo4j relationship
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
        MERGE (s)-[r:INSCRIT_A {
          dateInscription: datetime(),
          progression: 0,
          statut: 'actif'
        }]->(c)
        RETURN r
      `, {
        studentId: studentId ? studentId.toString() : '',
        courseId
      });

      console.log(`✅ Neo4j: Enrollment relationship created for student ${studentId} -> course ${courseId}`);
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in enrollment.created handler:', neo4jError.message);
    }

    // Update MongoDB stats
    try {
      await Course.findByIdAndUpdate(courseId, {
        $inc: { 'stats.totalEnrollments': 1 },
        $addToSet: { enrolledStudents: studentId ? studentId.toString() : '' }
      });
    } catch (mongoError) {
      console.warn('⚠️  MongoDB error in enrollment.created handler:', mongoError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await Promise.all([
            redis.del(`student:${studentId}:courses`),
            redis.del(`course:${courseId}:students`),
            redis.del(`course:${courseId}:enrollments`),
            redis.del(`student:${studentId}:dashboard`)
          ]);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }

    console.log(`✅ Enrollment ${enrollmentId} synchronized across databases`);
  } catch (error) {
    console.error('❌ Error handling enrollment.created:', error);
    // Don't throw - eventual consistency
  }
}

/**
 * Handle enrollment.cancelled event
 */
async function handleEnrollmentCancelled(data) {
  const { studentId, courseId } = data;

  try {
    // Update Neo4j relationship
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
        SET r.statut = 'annule'
      `, {
        studentId: studentId ? studentId.toString() : '',
        courseId
      });
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in enrollment.cancelled handler:', neo4jError.message);
    }

    // Update MongoDB stats
    try {
      await Course.findByIdAndUpdate(courseId, {
        $inc: { 'stats.totalEnrollments': -1 },
        $pull: { enrolledStudents: studentId ? studentId.toString() : '' }
      });
    } catch (mongoError) {
      console.warn('⚠️  MongoDB error in enrollment.cancelled handler:', mongoError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await Promise.all([
            redis.del(`student:${studentId}:courses`),
            redis.del(`course:${courseId}:students`),
            redis.del(`course:${courseId}:enrollments`),
            redis.del(`student:${studentId}:dashboard`)
          ]);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling enrollment.cancelled:', error);
  }
}

/**
 * Handle enrollment.progress.updated event
 */
async function handleEnrollmentProgressUpdated(data) {
  const { studentId, courseId, progress } = data;

  try {
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
        SET r.progression = $progress
      `, {
        studentId: studentId ? studentId.toString() : '',
        courseId,
        progress: Math.min(100, Math.max(0, progress))
      });
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in enrollment.progress.updated handler:', neo4jError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await redis.del(`student:${studentId}:courses`);
          await redis.del(`student:${studentId}:dashboard`);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling enrollment.progress.updated:', error);
  }
}

module.exports = {
  handleEnrollmentCreated,
  handleEnrollmentCancelled,
  handleEnrollmentProgressUpdated
};

