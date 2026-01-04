/**
 * Utilitaires pour la gestion des IDs entre PostgreSQL (INTEGER) et MongoDB (String)
 */

/**
 * Compare deux IDs en gérant les cas string/number
 * @param {string|number} id1 - Premier ID (peut être string ou number)
 * @param {string|number} id2 - Deuxième ID (peut être string ou number)
 * @returns {boolean} - true si les IDs sont égaux
 */
function compareIds(id1, id2) {
  if (!id1 || !id2) return false;
  // Convertir les deux en string pour comparaison
  return String(id1) === String(id2);
}

/**
 * Convertit un ID en string de manière sûre
 * @param {string|number} id - ID à convertir
 * @returns {string} - ID en string
 */
function toIdString(id) {
  if (id === null || id === undefined) return '';
  return String(id);
}

/**
 * Crée un filtre MongoDB pour teacherId ou createdBy
 * Gère les cas où l'ID peut être stocké comme string ou number
 * @param {string|number} userId - ID de l'utilisateur
 * @param {string} fieldName - Nom du champ ('teacherId' ou 'createdBy')
 * @returns {object} - Filtre MongoDB avec $or
 */
function createIdFilter(userId, fieldName = 'teacherId') {
  const userIdStr = toIdString(userId);
  const userIdNum = parseInt(userId);
  
  // Si userIdNum est NaN, utiliser seulement la string
  if (isNaN(userIdNum)) {
    return { [fieldName]: userIdStr };
  }
  
  // Utiliser $or pour gérer les deux formats
  return {
    $or: [
      { [fieldName]: userIdStr },
      { [fieldName]: userIdNum }
    ]
  };
}

/**
 * Vérifie si un utilisateur est propriétaire d'une ressource
 * @param {object} resource - Ressource (course, exam, etc.)
 * @param {string|number} userId - ID de l'utilisateur
 * @param {string} fieldName - Nom du champ ('teacherId' ou 'createdBy')
 * @returns {boolean} - true si l'utilisateur est propriétaire
 */
function isOwner(resource, userId, fieldName = 'teacherId') {
  if (!resource || !userId) return false;
  const resourceId = resource[fieldName];
  return compareIds(resourceId, userId);
}

module.exports = {
  compareIds,
  toIdString,
  createIdFilter,
  isOwner
};

