const Grade = require('../models/postgres/Grade');
const Enrollment = require('../models/postgres/Enrollment');
const { postgres } = require('../config/database');

class GradeService {
  /**
   * Calculate student's GPA (Grade Point Average)
   */
  async calculateGPA(studentId) {
    const grades = await Grade.findByStudent(studentId);
    
    if (grades.length === 0) {
      return { gpa: 0, totalCredits: 0, totalCourses: 0 };
    }

    // Get enrollments to calculate credits
    const enrollments = await Enrollment.findByStudent(studentId);
    const courseCredits = {};
    
    // TODO: Get actual credits from Course model
    // For now, assume each course has 3 credits
    enrollments.forEach(enrollment => {
      courseCredits[enrollment.id_cours] = 3;
    });

    let totalPoints = 0;
    let totalCredits = 0;

    grades.forEach(grade => {
      const credits = courseCredits[grade.id_cours] || 3;
      const percentage = grade.pourcentage || (grade.score / grade.max_score) * 100;
      
      // Convert percentage to GPA (4.0 scale)
      let gpaPoints = 0;
      if (percentage >= 90) gpaPoints = 4.0;
      else if (percentage >= 80) gpaPoints = 3.0;
      else if (percentage >= 70) gpaPoints = 2.0;
      else if (percentage >= 60) gpaPoints = 1.0;
      
      totalPoints += gpaPoints * credits;
      totalCredits += credits;
    });

    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

    return {
      gpa: parseFloat(gpa.toFixed(2)),
      totalCredits,
      totalCourses: new Set(grades.map(g => g.id_cours)).size
    };
  }

  /**
   * Get student transcript
   */
  async getTranscript(studentId) {
    const grades = await Grade.findByStudent(studentId);
    
    // Group by course
    const coursesMap = {};
    grades.forEach(grade => {
      if (!coursesMap[grade.id_cours]) {
        coursesMap[grade.id_cours] = {
          courseId: grade.id_cours,
          grades: [],
          average: 0,
          totalPoints: 0
        };
      }
      coursesMap[grade.id_cours].grades.push(grade);
      coursesMap[grade.id_cours].totalPoints += parseFloat(grade.score || 0);
    });

    // Calculate average per course
    const courses = Object.values(coursesMap).map(course => {
      course.average = course.grades.length > 0 
        ? course.totalPoints / course.grades.length 
        : 0;
      return course;
    });

    // Calculate overall average
    const overallAverage = courses.length > 0
      ? courses.reduce((sum, c) => sum + c.average, 0) / courses.length
      : 0;

    // Calculate GPA
    const { gpa, totalCredits } = await this.calculateGPA(studentId);

    return {
      courses,
      overallAverage: parseFloat(overallAverage.toFixed(2)),
      gpa,
      totalCredits,
      totalCourses: courses.length,
      totalGrades: grades.length
    };
  }

  /**
   * Get course statistics
   */
  async getCourseStatistics(courseId) {
    const stats = await Grade.getCourseStatistics(courseId);
    
    // Get grade distribution
    const grades = await Grade.findByCourse(courseId);
    const distribution = {
      'A (90-100%)': 0,
      'B (80-89%)': 0,
      'C (70-79%)': 0,
      'D (60-69%)': 0,
      'F (<60%)': 0
    };

    grades.forEach(grade => {
      const percentage = grade.pourcentage || (grade.score / grade.max_score) * 100;
      if (percentage >= 90) distribution['A (90-100%)']++;
      else if (percentage >= 80) distribution['B (80-89%)']++;
      else if (percentage >= 70) distribution['C (70-79%)']++;
      else if (percentage >= 60) distribution['D (60-69%)']++;
      else distribution['F (<60%)']++;
    });

    return {
      ...stats,
      distribution
    };
  }

  /**
   * Get student's grade for a specific course
   */
  async getStudentCourseGrade(studentId, courseId) {
    const grades = await Grade.findByStudentAndCourse(studentId, courseId);
    
    if (grades.length === 0) {
      return null;
    }

    const totalScore = grades.reduce((sum, g) => sum + parseFloat(g.score || 0), 0);
    const totalMaxScore = grades.reduce((sum, g) => sum + parseFloat(g.max_score || 20), 0);
    const average = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;

    return {
      grades,
      average: parseFloat(average.toFixed(2)),
      totalGrades: grades.length
    };
  }
}

module.exports = new GradeService();

