const redis = require('../config/redis');

/**
 * Cache Service - Centralized Redis caching with TTL strategies
 */
class CacheService {
  /**
   * Cache strategies based on data type
   */
  static TTL = {
    // Static data: long TTL
    COURSE_DETAILS: 3600 * 24,        // 24 hours
    USER_PROFILE: 3600 * 12,          // 12 hours
    
    // Semi-dynamic data: medium TTL
    RECOMMENDATIONS: 3600,             // 1 hour
    STUDENT_DASHBOARD: 300,           // 5 minutes
    TEACHER_DASHBOARD: 300,           // 5 minutes
    COURSE_LIST: 1800,                // 30 minutes
    POPULAR_COURSES: 3600,            // 1 hour
    
    // Dynamic data: short TTL
    COURSE_STUDENTS_COUNT: 60,        // 1 minute
    EXAM_ACTIVE_SESSION: 30,          // 30 seconds
    ENROLLMENTS: 1800,                // 30 minutes
    GRADES: 600,                      // 10 minutes
  };

  /**
   * Get cached data
   */
  static async get(key) {
    try {
      if (typeof redis.connect === 'function' && !redis.isOpen) {
        await redis.connect();
      }
      if (!redis.isOpen) {
        return null; // Redis non disponible
      }
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      // Ignorer silencieusement si Redis n'est pas disponible
      return null;
    }
  }

  /**
   * Set cached data with TTL
   */
  static async set(key, value, ttl = null) {
    try {
      if (typeof redis.connect === 'function' && !redis.isOpen) {
        await redis.connect();
      }
      if (!redis.isOpen) {
        return false; // Redis non disponible
      }
      const serialized = JSON.stringify(value);
      if (ttl) {
        await redis.setEx(key, ttl, serialized);
      } else {
        await redis.set(key, serialized);
      }
      return true;
    } catch (error) {
      // Ignorer silencieusement si Redis n'est pas disponible
      return false;
    }
  }

  /**
   * Delete cached data
   */
  static async del(key) {
    try {
      if (typeof redis.connect === 'function' && !redis.isOpen) {
        await redis.connect();
      }
      if (!redis.isOpen) {
        return false; // Redis non disponible
      }
      await redis.del(key);
      return true;
    } catch (error) {
      // Ignorer silencieusement si Redis n'est pas disponible
      return false;
    }
  }

  /**
   * Delete multiple keys matching pattern
   */
  static async delPattern(pattern) {
    try {
      if (typeof redis.connect === 'function' && !redis.isOpen) {
        await redis.connect();
      }
      if (!redis.isOpen) {
        return 0; // Redis non disponible
      }
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(keys);
      }
      return keys.length;
    } catch (error) {
      // Ignorer silencieusement si Redis n'est pas disponible
      return 0;
    }
  }

  /**
   * Cache course details
   */
  static async cacheCourse(courseId, courseData) {
    return await this.set(
      `course:${courseId}:details`,
      courseData,
      this.TTL.COURSE_DETAILS
    );
  }

  /**
   * Get cached course
   */
  static async getCachedCourse(courseId) {
    return await this.get(`course:${courseId}:details`);
  }

  /**
   * Cache popular courses
   */
  static async cachePopularCourses(courses) {
    return await this.set(
      'courses:popular',
      courses,
      this.TTL.POPULAR_COURSES
    );
  }

  /**
   * Get cached popular courses
   */
  static async getCachedPopularCourses() {
    return await this.get('courses:popular');
  }

  /**
   * Cache student dashboard
   */
  static async cacheStudentDashboard(studentId, dashboardData) {
    return await this.set(
      `student:${studentId}:dashboard`,
      dashboardData,
      this.TTL.STUDENT_DASHBOARD
    );
  }

  /**
   * Get cached student dashboard
   */
  static async getCachedStudentDashboard(studentId) {
    return await this.get(`student:${studentId}:dashboard`);
  }

  /**
   * Cache teacher dashboard
   */
  static async cacheTeacherDashboard(teacherId, dashboardData) {
    return await this.set(
      `teacher:${teacherId}:dashboard`,
      dashboardData,
      this.TTL.TEACHER_DASHBOARD
    );
  }

  /**
   * Get cached teacher dashboard
   */
  static async getCachedTeacherDashboard(teacherId) {
    return await this.get(`teacher:${teacherId}:dashboard`);
  }

  /**
   * Cache recommendations
   */
  static async cacheRecommendations(studentId, recommendations) {
    return await this.set(
      `recommendations:${studentId}`,
      recommendations,
      this.TTL.RECOMMENDATIONS
    );
  }

  /**
   * Get cached recommendations
   */
  static async getCachedRecommendations(studentId) {
    return await this.get(`recommendations:${studentId}`);
  }

  /**
   * Cache student courses
   */
  static async cacheStudentCourses(studentId, courses) {
    return await this.set(
      `student:${studentId}:courses`,
      courses,
      this.TTL.COURSE_LIST
    );
  }

  /**
   * Get cached student courses
   */
  static async getCachedStudentCourses(studentId) {
    return await this.get(`student:${studentId}:courses`);
  }

  /**
   * Invalidate all course-related cache
   */
  static async invalidateCourse(courseId) {
    await Promise.all([
      this.del(`course:${courseId}:details`),
      this.del(`course:${courseId}:students`),
      this.del(`course:${courseId}:enrollments`),
      this.del(`course:${courseId}:stats`),
      this.del(`course:${courseId}:grades`),
      this.del('courses:popular'),
      this.del('courses:published')
    ]);
  }

  /**
   * Invalidate all student-related cache
   */
  static async invalidateStudent(studentId) {
    await Promise.all([
      this.del(`student:${studentId}:dashboard`),
      this.del(`student:${studentId}:courses`),
      this.del(`student:${studentId}:grades`),
      this.del(`recommendations:${studentId}`)
    ]);
  }

  /**
   * Invalidate all enrollment-related cache
   */
  static async invalidateEnrollments(courseId, studentId = null) {
    const promises = [
      this.del(`course:${courseId}:enrollments`),
      this.del(`course:${courseId}:students`)
    ];
    
    if (studentId) {
      promises.push(
        this.del(`student:${studentId}:courses`),
        this.del(`student:${studentId}:dashboard`)
      );
    }
    
    await Promise.all(promises);
  }

  /**
   * Invalidate student dashboard cache
   */
  static async invalidateStudentDashboard(studentId) {
    return await this.del(`student:${studentId}:dashboard`);
  }

  /**
   * Invalidate course progress cache
   */
  static async invalidateCourseProgress(studentId, courseId) {
    return await this.delPattern(`progress:${studentId}:${courseId}*`);
  }

  /**
   * Invalidate certificates cache for a student
   */
  static async invalidateCertificates(studentId) {
    return await this.del(`certificates:${studentId}`);
  }
}

module.exports = CacheService;

