const multer = require('multer');
const path = require('path');
const fs = require('fs');
const storageService = require('../services/storageService');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = uploadsDir;

    // Organize files by type
    if (file.fieldname === 'avatar' || file.fieldname === 'profileImage') {
      uploadPath = path.join(uploadsDir, 'profiles');
    } else if (file.fieldname === 'thumbnail' || file.fieldname === 'courseImage' || file.fieldname === 'image') {
      uploadPath = path.join(uploadsDir, 'courses');
    } else if (file.fieldname === 'courseMaterial' || file.fieldname === 'material') {
      uploadPath = path.join(uploadsDir, 'materials');
    } else if (file.fieldname === 'examFile') {
      uploadPath = path.join(uploadsDir, 'exams');
    } else if (file.fieldname === 'messageAttachment') {
      uploadPath = path.join(uploadsDir, 'messages');
    } else {
      uploadPath = path.join(uploadsDir, 'general');
    }

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Define allowed file types
  const allowedTypes = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/gif': ['.gif'],
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'video/mp4': ['.mp4'],
    'video/quicktime': ['.mov'],
    'video/x-msvideo': ['.avi']
  };

  const fileExt = path.extname(file.originalname).toLowerCase();
  const mimeType = file.mimetype;

  if (allowedTypes[mimeType] && allowedTypes[mimeType].includes(fileExt)) {
    cb(null, true);
  } else {
    cb(new Error(`Type de fichier non autorisé. Types acceptés: ${Object.keys(allowedTypes).join(', ')}`), false);
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max file size
  }
});

// Middleware for single file upload
exports.uploadSingle = (fieldName) => {
  return upload.single(fieldName);
};

// Middleware for multiple files upload
exports.uploadMultiple = (fieldName, maxCount = 5) => {
  return upload.array(fieldName, maxCount);
};

// Middleware for multiple fields
exports.uploadFields = (fields) => {
  return upload.fields(fields);
};

// Specific upload middlewares
exports.uploadAvatar = upload.single('avatar');
exports.uploadCourseThumbnail = upload.single('thumbnail');
exports.uploadCourseImage = upload.single('image');
exports.uploadCourseMaterial = upload.array('materials', 10);
exports.uploadExamFile = upload.single('examFile');
exports.uploadMessageAttachment = upload.array('attachments', 5);

// Error handler for multer
exports.handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Fichier trop volumineux. Taille maximale: 50MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Trop de fichiers. Maximum autorisé: 5'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Champ de fichier inattendu'
      });
    }
  }

  if (err.message) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  next(err);
};

