'use client'

import { useEffect, useState, useRef } from 'react'
import './chat.css'

interface Source {
  title: string
  url: string
  similarity: number
}

interface Message {
  role: 'bot' | 'user'
  text: string
  sources?: Source[]
}

interface ChatConfig {
  name: string
  style: string
  length: string
  showSources: boolean
}

export default function ChatUI() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  const [chatConfig, setChatConfig] = useState<ChatConfig | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Format message text with markdown-like formatting
  const formatMessage = (text: string): string => {
    if (!text) return ''
    
    let formatted = text
    
    // Code blocks: ```code```
    formatted = formatted.replace(/```([\s\S]+?)```/g, '<pre><code>$1</code></pre>')
    
    // Bold: **text** or __text__
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    formatted = formatted.replace(/__(.+?)__/g, '<strong>$1</strong>')
    
    // Italic: *text* or _text_
    formatted = formatted.replace(/\*([^*]+?)\*/g, '<em>$1</em>')
    formatted = formatted.replace(/_([^_]+?)_/g, '<em>$1</em>')
    
    // Inline code: `code`
    formatted = formatted.replace(/`([^`]+?)`/g, '<code>$1</code>')
    
    // Links: [text](url)
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    
    // Numbered lists: 1. item
    formatted = formatted.replace(/^\d+\.\s+(.+)$/gm, '<li-num>$1</li-num>')
    
    // Bullet lists: - item or • item or * item
    formatted = formatted.replace(/^[\-•\*]\s+(.+)$/gm, '<li-bullet>$1</li-bullet>')
    
    // Wrap numbered lists
    formatted = formatted.replace(/(<li-num>[\s\S]+?<\/li-num>)+/g, (match) => {
      return '<ol>' + match.replace(/<li-num>/g, '<li>').replace(/<\/li-num>/g, '</li>') + '</ol>'
    })
    
    // Wrap bullet lists
    formatted = formatted.replace(/(<li-bullet>[\s\S]+?<\/li-bullet>)+/g, (match) => {
      return '<ul>' + match.replace(/<li-bullet>/g, '<li>').replace(/<\/li-bullet>/g, '</li>') + '</ul>'
    })
    
    // Headings
    formatted = formatted.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
    formatted = formatted.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
    formatted = formatted.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')
    
    // Horizontal rule (for sources separator)
    formatted = formatted.replace(/^---$/gm, '<hr class="sources-divider">')
    
    // Line breaks
    formatted = formatted.replace(/\n\n/g, '</p><p>')
    formatted = formatted.replace(/\n/g, '<br>')
    
    // Wrap in paragraph if not already wrapped
    if (!formatted.startsWith('<')) {
      formatted = '<p>' + formatted + '</p>'
    }
    
    // Clean up empty paragraphs
    formatted = formatted.replace(/<p><\/p>/g, '')
    
    return formatted
  }

  // Fetch chat config on mount
  useEffect(() => {
    async function fetchConfig() {
      try {
        const res = await fetch('/api/chat')
        const data = await res.json()
        if (data.config) {
          setChatConfig(data.config)
        }
      } catch (err) {
        console.log('Could not fetch chat config')
      }
    }
    fetchConfig()
  }, [])

  useEffect(() => {
    const welcomeMessage = chatConfig?.name 
      ? `👋 Hello! I'm ${chatConfig.name}. How can I help you today?`
      : '👋 Hello! How can I help you today?'
    
    setMessages([{ role: 'bot', text: welcomeMessage }])
  }, [chatConfig])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  async function send() {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setInput('')
    setLoading(true)

    try {
      console.log('Sending request to /api/chat...')
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMsg,
          sessionId 
        })
      })
      const json = await res.json()
      console.log('Response received:', json)
      
      setMessages(prev => [...prev, { 
        role: 'bot', 
        text: json.reply,
        sources: json.sources 
      }])
    } catch (err) {
      console.error('Error:', err)
      setMessages(prev => [...prev, { 
        role: 'bot', 
        text: '❌ Error: Unable to connect to the server.' 
      }])
    } finally {
      setLoading(false)
    }
  }

  async function clearHistory() {
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: '',
          sessionId,
          clearHistory: true 
        })
      })
      setMessages([{ 
        role: 'bot', 
        text: '🔄 Conversation cleared! How can I help you?' 
      }])
    } catch (err) {
      console.error('Error clearing history:', err)
    }
  }

  function handleKeyPress(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !loading) {
      send()
    }
  }

  const chatbotName = chatConfig?.name || 'AI Assistant'

  return (
    <div className="chat-root">
      <div className="chat-header">
        <div className="chat-avatar">🤖</div>
        <div className="chat-header-text">
          <h2>{chatbotName}</h2>
          <p><span className="status-dot"></span>Online</p>
        </div>
        <button 
          className="clear-btn" 
          onClick={clearHistory}
          title="Clear conversation history"
        >
          🗑️
        </button>
      </div>
      
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            <div className="message-avatar">
              {m.role === 'bot' ? '🤖' : '👤'}
            </div>
            <div className="message-wrapper">
              <div 
                className="message-content"
                dangerouslySetInnerHTML={{ __html: formatMessage(m.text) }}
              />
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="message bot">
            <div className="message-avatar">🤖</div>
            <div className="message-wrapper">
              <div className="message-content">
                <div className="typing-indicator">
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      <div className="composer">
        <div className="composer-input-wrapper">
          <input 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            onKeyPress={handleKeyPress}
            placeholder="Type your message..." 
            disabled={loading}
          />
        </div>
        <button onClick={send} disabled={loading}>
          {loading ? '⏳' : '🚀'} {loading ? 'Sending...' : 'Send'}
        </button>
      </div>
    </div>
  )
}
