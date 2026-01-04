const Course = require('../models/Course');
const { runQuery } = require('../config/neo4j');
const { redis } = require('../config/database');

class RecommendationService {
  /**
   * Get course recommendations for a student
   */
  async getRecommendations(studentId, limit = 5) {
    // Check Redis cache
    try {
      const cached = await redis.get(`recommendations:${studentId}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    let courseIds = [];

    try {
      // Strategy 1: Courses recommended after completed courses
      const result1 = await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[:A_VALIDE]->(c1:Cours)
        MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
        WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
        RETURN c2.id AS courseId, COUNT(*) AS score
        ORDER BY score DESC
        LIMIT $limit
      `, { studentId: studentId.toString(), limit });

      courseIds = result1.records.map(r => r.get('courseId'));

      // Strategy 2: If not enough, recommend based on similar students
      if (courseIds.length < limit) {
        const result2 = await runQuery(`
          MATCH (s:Etudiant {id: $studentId})-[:INSCRIT_A]->(c1:Cours)
          MATCH (s2:Etudiant)-[:INSCRIT_A]->(c1)
          WHERE s2.id <> $studentId
          MATCH (s2)-[:INSCRIT_A]->(c2:Cours)
          WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
          RETURN c2.id AS courseId, COUNT(DISTINCT s2) AS score
          ORDER BY score DESC
          LIMIT $limit
        `, { studentId: studentId.toString(), limit: limit - courseIds.length });

        const additionalIds = result2.records.map(r => r.get('courseId'));
        courseIds = [...new Set([...courseIds, ...additionalIds])];
      }

      // Strategy 3: If still not enough, recommend popular courses
      if (courseIds.length < limit) {
        const result3 = await runQuery(`
          MATCH (c:Cours)
          WHERE NOT (c)<-[:INSCRIT_A|A_VALIDE]-(:Etudiant {id: $studentId})
          OPTIONAL MATCH (c)<-[:INSCRIT_A]-(e:Etudiant)
          WITH c, COUNT(e) AS enrollmentCount
          ORDER BY enrollmentCount DESC
          LIMIT $limit
          RETURN c.id AS courseId
        `, { studentId: studentId.toString(), limit: limit - courseIds.length });

        const popularIds = result3.records.map(r => r.get('courseId'));
        courseIds = [...new Set([...courseIds, ...popularIds])];
      }
    } catch (error) {
      console.error('Neo4j query error:', error);
      // If Neo4j fails, return empty array
      return [];
    }

    // Get course details from MongoDB
    const courses = await Course.find({
      _id: { $in: courseIds },
      isPublished: true
    }).limit(limit);

    // Cache results (1 hour)
    try {
      await redis.setEx(
        `recommendations:${studentId}`,
        3600,
        JSON.stringify(courses)
      );
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    return courses;
  }

  /**
   * Get learning path for a student
   */
  async getLearningPath(studentId, targetCourseId) {
    try {
      const result = await runQuery(`
        MATCH path = shortestPath(
          (s:Etudiant {id: $studentId})-[:A_VALIDE*]->(target:Cours {id: $targetCourseId})
        )
        RETURN path
      `, { 
        studentId: studentId.toString(), 
        targetCourseId 
      });

      if (result.records.length === 0) {
        // If no direct path, find prerequisite path
        const prereqResult = await runQuery(`
          MATCH (target:Cours {id: $targetCourseId})<-[:RECOMMANDE_APRES*]-(prereq:Cours)
          WHERE NOT (prereq)<-[:A_VALIDE]-(:Etudiant {id: $studentId})
          RETURN prereq.id AS courseId
          ORDER BY prereq.id
        `, { 
          studentId: studentId.toString(), 
          targetCourseId 
        });

        const courseIds = prereqResult.records.map(r => r.get('courseId'));
        const courses = await Course.find({
          _id: { $in: courseIds },
          isPublished: true
        });

        return courses;
      }

      // Extract course IDs from path
      const path = result.records[0].get('path');
      const courseIds = path.segments
        .map(seg => seg.end.properties.id)
        .filter(id => id !== targetCourseId);

      const courses = await Course.find({
        _id: { $in: courseIds },
        isPublished: true
      });

      return courses;
    } catch (error) {
      console.error('Error getting learning path:', error);
      return [];
    }
  }

  /**
   * Mark course as completed
   */
  async markCourseCompleted(studentId, courseId) {
    try {
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
        DELETE r
        MERGE (s)-[:A_VALIDE {
          dateValidation: datetime(),
          score: 100
        }]->(c)
      `, { 
        studentId: studentId.toString(), 
        courseId 
      });

      // Invalidate recommendations cache
      await redis.del(`recommendations:${studentId}`);
    } catch (error) {
      console.error('Error marking course as completed:', error);
      throw error;
    }
  }
}

module.exports = new RecommendationService();

