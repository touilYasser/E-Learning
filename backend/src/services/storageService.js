const cloudinary = require('cloudinary').v2;
const fs = require('fs').promises;
const path = require('path');

/**
 * Service de stockage de fichiers
 * Utilise Cloudinary (plan gratuit: 25GB)
 */
class StorageService {
  constructor() {
    this.isConfigured = false;
    this.initializeCloudinary();
  }

  /**
   * Initialise Cloudinary
   */
  initializeCloudinary() {
    if (process.env.CLOUDINARY_CLOUD_NAME && 
        process.env.CLOUDINARY_API_KEY && 
        process.env.CLOUDINARY_API_SECRET) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
      });
      this.isConfigured = true;
      console.log('✅ Cloudinary configuré et prêt');
    } else {
      console.warn('⚠️ Cloudinary non configuré. Utilisation du stockage local.');
      console.warn('💡 Pour activer Cloudinary, configurez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans .env');
    }
  }

  /**
   * Upload un fichier vers Cloudinary ou local
   */
  async uploadFile(filePath, options = {}) {
    const {
      folder = 'cipher-pol',
      resourceType = 'auto', // 'image', 'video', 'raw', 'auto'
      transformation = [],
      publicId = null
    } = options;

    // Si Cloudinary est configuré, utiliser Cloudinary
    if (this.isConfigured) {
      try {
        const result = await cloudinary.uploader.upload(filePath, {
          folder,
          resource_type: resourceType,
          transformation,
          public_id: publicId,
          overwrite: true,
          invalidate: true
        });

        // Supprimer le fichier local après upload réussi
        try {
          await fs.unlink(filePath);
        } catch (err) {
          console.warn('Erreur suppression fichier local:', err);
        }

        return {
          success: true,
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          provider: 'cloudinary'
        };
      } catch (error) {
        console.error('❌ Erreur upload Cloudinary:', error);
        // Fallback vers stockage local
        return this.uploadLocal(filePath, folder);
      }
    }

    // Sinon, utiliser le stockage local
    return this.uploadLocal(filePath, folder);
  }

  /**
   * Upload vers stockage local
   */
  async uploadLocal(filePath, folder = 'uploads') {
    try {
      const fileName = path.basename(filePath);
      const uploadDir = path.join(process.cwd(), 'uploads', folder);
      
      // Créer le dossier s'il n'existe pas
      await fs.mkdir(uploadDir, { recursive: true });
      
      const destPath = path.join(uploadDir, fileName);
      
      // Copier le fichier
      await fs.copyFile(filePath, destPath);
      
      // Supprimer le fichier temporaire
      await fs.unlink(filePath);
      
      const url = `/uploads/${folder}/${fileName}`;
      
      return {
        success: true,
        url,
        fileName,
        provider: 'local'
      };
    } catch (error) {
      console.error('❌ Erreur upload local:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Upload une image avec compression automatique
   */
  async uploadImage(filePath, options = {}) {
    const {
      folder = 'cipher-pol/images',
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 'auto:good'
    } = options;

    const transformation = [
      { width: maxWidth, height: maxHeight, crop: 'limit' },
      { quality },
      { fetch_format: 'auto' }
    ];

    return await this.uploadFile(filePath, {
      folder,
      resourceType: 'image',
      transformation
    });
  }

  /**
   * Upload un PDF
   */
  async uploadPDF(filePath, options = {}) {
    const { folder = 'cipher-pol/documents' } = options;

    return await this.uploadFile(filePath, {
      folder,
      resourceType: 'raw'
    });
  }

  /**
   * Upload une vidéo
   */
  async uploadVideo(filePath, options = {}) {
    const {
      folder = 'cipher-pol/videos',
      maxWidth = 1920,
      maxHeight = 1080
    } = options;

    const transformation = [
      { width: maxWidth, height: maxHeight, crop: 'limit' },
      { quality: 'auto' }
    ];

    return await this.uploadFile(filePath, {
      folder,
      resourceType: 'video',
      transformation
    });
  }

  /**
   * Supprimer un fichier
   */
  async deleteFile(publicIdOrUrl) {
    // Si c'est une URL Cloudinary, extraire le public_id
    if (publicIdOrUrl.includes('cloudinary.com')) {
      try {
        const publicId = this.extractPublicIdFromUrl(publicIdOrUrl);
        const result = await cloudinary.uploader.destroy(publicId);
        return {
          success: result.result === 'ok',
          message: result.result
        };
      } catch (error) {
        console.error('❌ Erreur suppression Cloudinary:', error);
        return { success: false, error: error.message };
      }
    }

    // Sinon, supprimer le fichier local
    try {
      const filePath = path.join(process.cwd(), publicIdOrUrl);
      await fs.unlink(filePath);
      return { success: true };
    } catch (error) {
      console.error('❌ Erreur suppression fichier local:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Extraire le public_id d'une URL Cloudinary
   */
  extractPublicIdFromUrl(url) {
    const match = url.match(/\/v\d+\/(.+)\.(jpg|jpeg|png|gif|pdf|mp4|webm)/);
    return match ? match[1] : null;
  }

  /**
   * Générer une URL signée pour upload direct depuis le frontend
   */
  generateUploadSignature(folder = 'cipher-pol') {
    if (!this.isConfigured) {
      return null;
    }

    const timestamp = Math.round(new Date().getTime() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      process.env.CLOUDINARY_API_SECRET
    );

    return {
      signature,
      timestamp,
      folder,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY
    };
  }
}

module.exports = new StorageService();

