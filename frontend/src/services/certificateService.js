import api from './api'

export const certificateService = {
  // Générer un certificat
  generateCertificate: async (courseId) => {
    const response = await api.post(`/certificates/course/${courseId}`)
    return response.data
  },

  // Obtenir mes certificats
  getMyCertificates: async () => {
    const response = await api.get('/certificates/me')
    return response.data
  },

  // Vérifier un certificat (public)
  verifyCertificate: async (certificateNumber) => {
    const response = await api.get(`/certificates/verify/${certificateNumber}`)
    return response.data
  }
}

