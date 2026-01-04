import api from './api'

export const forumService = {
  // Obtenir tous les posts du forum
  getAllPosts: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)
    if (params.tags) {
      const tags = Array.isArray(params.tags) ? params.tags : [params.tags]
      tags.forEach(tag => queryParams.append('tags', tag))
    }

    const response = await api.get(`/forum?${queryParams.toString()}`)
    return response.data
  },

  // Obtenir les posts d'un cours
  getPostsByCourse: async (courseId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)
    if (params.tags) {
      const tags = Array.isArray(params.tags) ? params.tags : [params.tags]
      tags.forEach(tag => queryParams.append('tags', tag))
    }

    const response = await api.get(`/forum/course/${courseId}?${queryParams.toString()}`)
    return response.data
  },

  // Obtenir un post par ID
  getPostById: async (postId) => {
    const response = await api.get(`/forum/posts/${postId}`)
    return response.data
  },

  // Créer un post
  createPost: async (courseId, postData) => {
    const response = await api.post(`/forum/course/${courseId}`, postData)
    return response.data
  },

  // Mettre à jour un post
  updatePost: async (postId, postData) => {
    const response = await api.put(`/forum/posts/${postId}`, postData)
    return response.data
  },

  // Supprimer un post
  deletePost: async (postId) => {
    const response = await api.delete(`/forum/posts/${postId}`)
    return response.data
  },

  // Répondre à un post
  replyToPost: async (postId, content) => {
    const response = await api.post(`/forum/posts/${postId}/reply`, { content })
    return response.data
  },

  // Liker un post
  likePost: async (postId) => {
    const response = await api.put(`/forum/posts/${postId}/like`)
    return response.data
  }
}

