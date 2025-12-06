// In-memory conversation store for multi-turn chat sessions
// In production, you'd want to use Redis or a database

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

interface Conversation {
  messages: Message[]
  lastActivity: number
}

class ConversationStore {
  private conversations: Map<string, Conversation> = new Map()
  private maxMessages: number = 10 // Keep last 10 messages per conversation
  private sessionTimeout: number = 30 * 60 * 1000 // 30 minutes

  // Get or create a conversation
  getConversation(sessionId: string): Message[] {
    const conversation = this.conversations.get(sessionId)
    
    if (!conversation) {
      return []
    }

    // Check if session expired
    if (Date.now() - conversation.lastActivity > this.sessionTimeout) {
      this.conversations.delete(sessionId)
      return []
    }

    return conversation.messages
  }

  // Add a message to conversation
  addMessage(sessionId: string, role: 'user' | 'assistant', content: string): void {
    let conversation = this.conversations.get(sessionId)

    if (!conversation) {
      conversation = {
        messages: [],
        lastActivity: Date.now()
      }
    }

    conversation.messages.push({
      role,
      content,
      timestamp: Date.now()
    })

    // Keep only last N messages
    if (conversation.messages.length > this.maxMessages) {
      conversation.messages = conversation.messages.slice(-this.maxMessages)
    }

    conversation.lastActivity = Date.now()
    this.conversations.set(sessionId, conversation)
  }

  // Clear a conversation
  clearConversation(sessionId: string): void {
    this.conversations.delete(sessionId)
  }

  // Get conversation history formatted for Gemini
  getFormattedHistory(sessionId: string): string {
    const messages = this.getConversation(sessionId)
    
    if (messages.length === 0) {
      return ''
    }

    let history = '\n\n--- Previous conversation ---\n'
    messages.forEach(msg => {
      const role = msg.role === 'user' ? 'User' : 'Assistant'
      history += `${role}: ${msg.content}\n`
    })
    history += '--- End of previous conversation ---\n'

    return history
  }

  // Cleanup expired sessions (call periodically)
  cleanup(): void {
    const now = Date.now()
    for (const [sessionId, conversation] of this.conversations.entries()) {
      if (now - conversation.lastActivity > this.sessionTimeout) {
        this.conversations.delete(sessionId)
      }
    }
  }

  // Get stats
  getStats() {
    return {
      activeSessions: this.conversations.size,
      maxMessages: this.maxMessages,
      sessionTimeoutMinutes: this.sessionTimeout / 60000
    }
  }
}

// Create singleton instance
const conversationStore = new ConversationStore()

// Cleanup expired sessions every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => conversationStore.cleanup(), 5 * 60 * 1000)
}

export default conversationStore
export type { Message, Conversation }

