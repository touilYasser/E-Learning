const { runQuery } = require('../../config/neo4j');
const Course = require('../../models/Course');
const redis = require('../../config/redis');

/**
 * Event handlers for course-related events
 */

/**
 * Handle course.created event
 * - Create Neo4j node for the course
 */
async function handleCourseCreated(data) {
  const { courseId, title, teacherId, category, level } = data;

  try {
    // Create course node in Neo4j
    try {
      await runQuery(`
        MERGE (c:Cours {id: $courseId})
        SET c.titre = $title,
            c.categorie = $category,
            c.niveau = $level,
            c.createdAt = datetime()
        
        WITH c
        MATCH (t:Enseignant {id: $teacherId})
        MERGE (t)-[:ENSEIGNE]->(c)
      `, {
        courseId,
        title,
        teacherId: teacherId ? teacherId.toString() : '',
        category,
        level
      });

      console.log(`✅ Neo4j: Course node created for ${courseId}`);
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in course.created handler:', neo4jError.message);
    }
  } catch (error) {
    console.error('❌ Error handling course.created:', error);
    // Ne pas throw - eventual consistency
  }
}

/**
 * Handle course.updated event
 * - Update Neo4j node
 */
async function handleCourseUpdated(data) {
  const { courseId, updates } = data;

  try {
    const setClauses = [];
    const params = { courseId };

    if (updates.title) {
      setClauses.push('c.titre = $title');
      params.title = updates.title;
    }
    if (updates.category) {
      setClauses.push('c.categorie = $category');
      params.category = updates.category;
    }
    if (updates.level) {
      setClauses.push('c.niveau = $level');
      params.level = updates.level;
    }

    if (setClauses.length > 0) {
      try {
        await runQuery(`
          MATCH (c:Cours {id: $courseId})
          SET ${setClauses.join(', ')}
        `, params);

        console.log(`✅ Neo4j: Course node updated for ${courseId}`);
      } catch (neo4jError) {
        console.warn('⚠️  Neo4j error in course.updated handler:', neo4jError.message);
      }
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await redis.del(`course:${courseId}:details`);
          await redis.del(`course:${courseId}:enrollments`);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling course.updated:', error);
  }
}

/**
 * Handle course.deleted event
 * - Delete Neo4j node and relationships
 */
async function handleCourseDeleted(data) {
  const { courseId } = data;

  try {
    try {
      await runQuery(`
        MATCH (c:Cours {id: $courseId})
        DETACH DELETE c
      `, { courseId });

      console.log(`✅ Neo4j: Course node deleted for ${courseId}`);
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in course.deleted handler:', neo4jError.message);
    }

    // Invalidate all related caches
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          const keys = await redis.keys(`course:${courseId}:*`);
          if (keys && keys.length > 0) {
            await redis.del(keys);
          }
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling course.deleted:', error);
  }
}

/**
 * Handle course.published event
 * - Update Neo4j and invalidate cache
 */
async function handleCoursePublished(data) {
  const { courseId } = data;

  try {
    try {
      await runQuery(`
        MATCH (c:Cours {id: $courseId})
        SET c.isPublished = true,
            c.publishedAt = datetime()
      `, { courseId });
    } catch (neo4jError) {
      console.warn('⚠️  Neo4j error in course.published handler:', neo4jError.message);
    }

    // Invalidate cache
    try {
      if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
        if (!redis.isOpen && typeof redis.connect === 'function') {
          await redis.connect();
        }
        if (redis.isOpen) {
          await redis.del('courses:popular');
          await redis.del('courses:published');
          await redis.del(`course:${courseId}:details`);
        }
      }
    } catch (redisError) {
      // Ignorer silencieusement si Redis n'est pas disponible
    }
  } catch (error) {
    console.error('❌ Error handling course.published:', error);
  }
}

module.exports = {
  handleCourseCreated,
  handleCourseUpdated,
  handleCourseDeleted,
  handleCoursePublished
};

