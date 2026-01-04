const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const Teacher = require('../models/postgres/Teacher');

// @desc    Obtenir mon profil
// @route   GET /api/users/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Récupérer les données spécifiques au rôle
    let roleData = {};
    if (user.role === 'student') {
      const student = await Student.findById(user.id);
      if (student) {
        roleData = {
          matricule: student.matricule,
          filiere: student.filiere,
          niveau: student.niveau,
          dateInscription: student.date_inscription
        };
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findById(user.id);
      if (teacher) {
        roleData = {
          teacherId: teacher.teacher_id,
          specialization: teacher.specialization
        };
      }
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name,
          avatarUrl: user.avatar_url,
          phone: user.phone,
          bio: user.bio,
          isActive: user.is_active,
          lastLogin: user.last_login,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
          ...roleData
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil'
    });
  }
};

// @desc    Mettre à jour mon profil
// @route   PUT /api/users/me
// @access  Private
exports.updateMe = async (req, res) => {
  try {
    const { firstName, lastName, phone, bio } = req.body;
    
    const updateData = {};
    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;

    const updatedUser = await User.update(req.user.id, updateData);

    res.json({
      success: true,
      message: 'Profil mis à jour avec succès',
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.first_name,
          lastName: updatedUser.last_name,
          phone: updatedUser.phone,
          bio: updatedUser.bio
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du profil'
    });
  }
};

// @desc    Mettre à jour mon avatar
// @route   PUT /api/users/me/avatar
// @access  Private
exports.updateAvatar = async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    
    if (!avatarUrl) {
      return res.status(400).json({
        success: false,
        message: 'URL de l\'avatar requise'
      });
    }

    const updatedUser = await User.update(req.user.id, { avatar_url: avatarUrl });

    res.json({
      success: true,
      message: 'Avatar mis à jour avec succès',
      data: {
        avatarUrl: updatedUser.avatar_url
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'avatar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l\'avatar'
    });
  }
};

// @desc    Obtenir mes cours
// @route   GET /api/users/me/courses
// @access  Private
exports.getMyCourses = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    
    if (userRole === 'student') {
      // Pour les étudiants : retourner les cours auxquels ils sont inscrits
      const Enrollment = require('../models/postgres/Enrollment');
      const Course = require('../models/Course');
      
      const enrollments = await Enrollment.findByStudent(userId);
      const courseIds = enrollments.map(e => e.id_cours);
      
      if (courseIds.length === 0) {
        return res.json({
          success: true,
          count: 0,
          data: {
            courses: [],
            message: 'Vous n\'êtes inscrit à aucun cours'
          }
        });
      }
      
      const courses = await Course.find({
        _id: { $in: courseIds },
        isPublished: true
      }).select('-materials').sort({ createdAt: -1 });
      
      res.json({
        success: true,
        count: courses.length,
        data: {
          courses
        }
      });
    } else if (userRole === 'teacher') {
      // Pour les enseignants : retourner leurs propres cours
      const Course = require('../models/Course');
      const teacherIdStr = String(userId);
      
      const courses = await Course.find({
        teacherId: teacherIdStr
      }).select('-materials').sort({ createdAt: -1 });
      
      res.json({
        success: true,
        count: courses.length,
        data: {
          courses
        }
      });
    } else {
      // Pour les admins : retourner tous les cours
      const Course = require('../models/Course');
      const courses = await Course.find()
        .select('-materials')
        .sort({ createdAt: -1 });
      
      res.json({
        success: true,
        count: courses.length,
        data: {
          courses
        }
      });
    }
  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des cours'
    });
  }
};

// @desc    Obtenir tous les utilisateurs (Admin)
// @route   GET /api/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const { role, isActive, limit, offset } = req.query;
    
    const filters = {};
    if (role) filters.role = role;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (limit) filters.limit = parseInt(limit);
    if (offset) filters.offset = parseInt(offset);

    const users = await User.findAll(filters);

    res.json({
      success: true,
      count: users.length,
      data: {
        users
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs'
    });
  }
};

// @desc    Obtenir un utilisateur par ID (Admin)
// @route   GET /api/users/:id
// @access  Private/Admin
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Récupérer les données spécifiques au rôle
    let roleData = {};
    if (user.role === 'student') {
      const student = await Student.findById(user.id);
      if (student) {
        roleData = {
          matricule: student.matricule,
          filiere: student.filiere,
          niveau: student.niveau
        };
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findById(user.id);
      if (teacher) {
        roleData = {
          teacherId: teacher.teacher_id,
          specialization: teacher.specialization
        };
      }
    }

    res.json({
      success: true,
      data: {
        user: {
          ...user,
          ...roleData
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'utilisateur'
    });
  }
};

// @desc    Mettre à jour un utilisateur (Admin)
// @route   PUT /api/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res) => {
  try {
    const { firstName, lastName, phone, bio, isActive } = req.body;
    
    const updateData = {};
    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    if (isActive !== undefined) updateData.is_active = isActive;

    const updatedUser = await User.update(req.params.id, updateData);

    res.json({
      success: true,
      message: 'Utilisateur mis à jour avec succès',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l\'utilisateur'
    });
  }
};

// @desc    Supprimer un utilisateur (Admin)
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
  try {
    // Ne pas permettre la suppression de soi-même
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte'
      });
    }

    await User.delete(req.params.id);

    res.json({
      success: true,
      message: 'Utilisateur supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'utilisateur'
    });
  }
};

// @desc    Activer un utilisateur (Admin)
// @route   PUT /api/users/:id/activate
// @access  Private/Admin
exports.activateUser = async (req, res) => {
  try {
    const updatedUser = await User.update(req.params.id, { is_active: true });

    res.json({
      success: true,
      message: 'Utilisateur activé avec succès',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'activation de l\'utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'activation de l\'utilisateur'
    });
  }
};

// @desc    Désactiver un utilisateur (Admin)
// @route   PUT /api/users/:id/deactivate
// @access  Private/Admin
exports.deactivateUser = async (req, res) => {
  try {
    // Ne pas permettre la désactivation de soi-même
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas désactiver votre propre compte'
      });
    }

    const updatedUser = await User.update(req.params.id, { is_active: false });

    res.json({
      success: true,
      message: 'Utilisateur désactivé avec succès',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Erreur lors de la désactivation de l\'utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la désactivation de l\'utilisateur'
    });
  }
};

// @desc    Obtenir tous les étudiants
// @route   GET /api/users/students
// @access  Private/Admin/Teacher
exports.getAllStudents = async (req, res) => {
  try {
    const { filiere, limit } = req.query;
    
    const filters = {};
    if (filiere) filters.filiere = filiere;
    if (limit) filters.limit = parseInt(limit);

    const students = await Student.findAll(filters);

    res.json({
      success: true,
      count: students.length,
      data: {
        students
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des étudiants:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des étudiants'
    });
  }
};

// @desc    Obtenir un étudiant par ID
// @route   GET /api/users/students/:id
// @access  Private/Admin/Teacher
exports.getStudentById = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Étudiant non trouvé'
      });
    }

    res.json({
      success: true,
      data: {
        student
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'étudiant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'étudiant'
    });
  }
};

// @desc    Obtenir tous les enseignants
// @route   GET /api/users/teachers
// @access  Public (authentifié)
exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await Teacher.findAll();

    res.json({
      success: true,
      count: teachers.length,
      data: {
        teachers
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des enseignants:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des enseignants'
    });
  }
};

// @desc    Obtenir un enseignant par ID
// @route   GET /api/users/teachers/:id
// @access  Public (authentifié)
exports.getTeacherById = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Enseignant non trouvé'
      });
    }

    res.json({
      success: true,
      data: {
        teacher
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'enseignant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'enseignant'
    });
  }
};

