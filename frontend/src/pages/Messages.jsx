import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useSocket } from '../contexts/SocketContext'
import { 
  FaComments, 
  FaPaperPlane, 
  FaUserCircle,
  FaClock,
  FaSearch
} from 'react-icons/fa'

const Messages = () => {
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const messagesEndRef = useRef(null)
  const { socket, on } = useSocket()
  const queryClient = useQueryClient()

  const { data: conversations, refetch: refetchConversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await api.get('/messages/conversations')
      return response.data.data.conversations
    }
  })

  const { data: messages, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return []
      const response = await api.get(`/messages/conversations/${selectedConversation}/messages`)
      return response.data.data.messages
    },
    enabled: !!selectedConversation
  })

  const sendMutation = useMutation({
    mutationFn: async (content) => {
      const response = await api.post(`/messages/conversations/${selectedConversation}/messages`, {
        content
      })
      return response.data
    },
    onSuccess: () => {
      setMessage('')
      refetchMessages()
    }
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (socket) {
      const cleanup = on('newMessage', (data) => {
        if (data.conversationId === selectedConversation) {
          refetchMessages()
        }
        refetchConversations()
      })
      return cleanup
    }
  }, [socket, selectedConversation, on, refetchMessages, refetchConversations])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!message.trim() || !selectedConversation) return
    sendMutation.mutate(message)
  }

  const filteredConversations = conversations?.filter(conv => 
    conv.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lastMessage?.content?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || []

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Messages</h1>
              <p className="text-gray-600 dark:text-gray-400">
                Communiquez avec vos enseignants et camarades de classe
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <FaComments className="text-green-600 dark:text-green-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-250px)]">
          {/* Conversations Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm h-full flex flex-col">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400 dark:text-gray-500" />
                  </div>
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {filteredConversations.length > 0 ? (
                  filteredConversations.map((conv) => (
                    <button
                      key={conv._id}
                      onClick={() => setSelectedConversation(conv._id)}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        selectedConversation === conv._id
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-300 border-2 border-primary-300 dark:border-primary-600 shadow-sm'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <FaUserCircle className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white mb-1 truncate">
                            {conv.title || 'Conversation'}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1 mb-1">
                            {conv.lastMessage?.content || 'Aucun message'}
                          </div>
                          {conv.lastMessage?.sentAt && (
                            <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                              <FaClock className="text-xs" />
                              {new Date(conv.lastMessage.sentAt).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short'
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FaComments className="text-gray-400 dark:text-gray-500 text-2xl" />
                    </div>
                    <p className="text-sm">Aucune conversation</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="lg:col-span-2">
            {selectedConversation ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col h-full">
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages?.length > 0 ? (
                    messages.map((msg) => (
                      <div
                        key={msg._id}
                        className={`flex ${msg.senderId === 'me' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className="flex items-end gap-2 max-w-xs lg:max-w-md">
                          {msg.senderId !== 'me' && (
                            <div className="w-8 h-8 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <FaUserCircle className="text-white text-xs" />
                            </div>
                          )}
                          <div
                            className={`px-4 py-3 rounded-2xl ${
                              msg.senderId === 'me'
                                ? 'bg-gradient-to-br from-primary-600 to-primary-700 text-white rounded-br-none'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-none'
                            }`}
                          >
                            <p className="break-words text-sm">{msg.content}</p>
                            <p className={`text-xs mt-2 flex items-center gap-1 ${
                              msg.senderId === 'me' ? 'text-white/70' : 'text-gray-500 dark:text-gray-400'
                            }`}>
                              <FaClock className="text-xs" />
                              {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          {msg.senderId === 'me' && (
                            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                              <FaUserCircle className="text-white text-xs" />
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaComments className="text-gray-400 dark:text-gray-500 text-2xl" />
                      </div>
                      <p className="text-sm">Aucun message dans cette conversation</p>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSend} className="p-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tapez un message..."
                      className="flex-1 px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                    />
                    <button
                      type="submit"
                      disabled={sendMutation.isLoading || !message.trim()}
                      className="px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-lg"
                    >
                      <FaPaperPlane />
                      {sendMutation.isLoading ? 'Envoi...' : 'Envoyer'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center h-full flex items-center justify-center">
                <div>
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FaComments className="text-gray-400 dark:text-gray-500 text-2xl" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    Sélectionnez une conversation
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Choisissez une conversation dans la liste pour commencer à discuter
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Messages
