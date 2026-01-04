const multer = require('multer');
const path = require('path');
const fs = require('fs');
const storageService = require('../services/storageService');

// Dossier temporaire pour les uploads avant traitement
const tempDir = path.join(__dirname, '../../uploads/temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// Storage temporaire (fichiers seront uploadés vers Cloudinary/local après)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/gif': ['.gif'],
    'image/webp': ['.webp'],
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

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  }
});

/**
 * Middleware pour uploader un fichier vers Cloudinary/local
 * Après l'upload multer, le fichier est traité par storageService
 */
const processUpload = async (req, res, next) => {
  if (!req.file && !req.files) {
    return next();
  }

  try {
    // Si un seul fichier
    if (req.file) {
      const filePath = req.file.path;
      const fileType = req.file.mimetype.split('/')[0]; // 'image', 'video', 'application'
      
      let result;
      if (fileType === 'image') {
        result = await storageService.uploadImage(filePath, {
          folder: req.uploadFolder || 'cipher-pol'
        });
      } else if (fileType === 'video') {
        result = await storageService.uploadVideo(filePath, {
          folder: req.uploadFolder || 'cipher-pol/videos'
        });
      } else if (req.file.mimetype === 'application/pdf') {
        result = await storageService.uploadPDF(filePath, {
          folder: req.uploadFolder || 'cipher-pol/documents'
        });
      } else {
        result = await storageService.uploadFile(filePath, {
          folder: req.uploadFolder || 'cipher-pol'
        });
      }

      if (result.success) {
        req.file.url = result.url;
        req.file.publicId = result.publicId;
        req.file.provider = result.provider;
      } else {
        throw new Error(result.error || 'Erreur upload fichier');
      }
    }

    // Si plusieurs fichiers
    if (req.files && Array.isArray(req.files)) {
      const processedFiles = [];
      for (const file of req.files) {
        const filePath = file.path;
        const fileType = file.mimetype.split('/')[0];
        
        let result;
        if (fileType === 'image') {
          result = await storageService.uploadImage(filePath, {
            folder: req.uploadFolder || 'cipher-pol'
          });
        } else if (fileType === 'video') {
          result = await storageService.uploadVideo(filePath, {
            folder: req.uploadFolder || 'cipher-pol/videos'
          });
        } else if (file.mimetype === 'application/pdf') {
          result = await storageService.uploadPDF(filePath, {
            folder: req.uploadFolder || 'cipher-pol/documents'
          });
        } else {
          result = await storageService.uploadFile(filePath, {
            folder: req.uploadFolder || 'cipher-pol'
          });
        }

        if (result.success) {
          file.url = result.url;
          file.publicId = result.publicId;
          file.provider = result.provider;
          processedFiles.push(file);
        }
      }
      req.files = processedFiles;
    }

    next();
  } catch (error) {
    console.error('Erreur traitement upload:', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors du traitement du fichier',
      error: error.message
    });
  }
};

// Middleware pour upload avatar
exports.uploadAvatar = [
  upload.single('avatar'),
  (req, res, next) => {
    req.uploadFolder = 'cipher-pol/avatars';
    next();
  },
  processUpload
];

// Middleware pour upload matériel de cours
exports.uploadCourseMaterial = [
  upload.array('materials', 10),
  (req, res, next) => {
    req.uploadFolder = 'cipher-pol/courses/materials';
    next();
  },
  processUpload
];

// Middleware pour upload fichier examen
exports.uploadExamFile = [
  upload.single('examFile'),
  (req, res, next) => {
    req.uploadFolder = 'cipher-pol/exams';
    next();
  },
  processUpload
];

// Middleware pour upload pièce jointe message
exports.uploadMessageAttachment = [
  upload.array('attachments', 5),
  (req, res, next) => {
    req.uploadFolder = 'cipher-pol/messages';
    next();
  },
  processUpload
];

// Middleware générique
exports.uploadSingle = (fieldName, folder = 'cipher-pol') => {
  return [
    upload.single(fieldName),
    (req, res, next) => {
      req.uploadFolder = folder;
      next();
    },
    processUpload
  ];
};

exports.uploadMultiple = (fieldName, maxCount = 5, folder = 'cipher-pol') => {
  return [
    upload.array(fieldName, maxCount),
    (req, res, next) => {
      req.uploadFolder = folder;
      next();
    },
    processUpload
  ];
};

// Error handler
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
        message: `Trop de fichiers. Maximum autorisé: ${err.limit}`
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

