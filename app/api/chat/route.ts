import { NextRequest, NextResponse } from 'next/server'
import vectorStore from '@/lib/vectorStore'
import conversationStore from '@/lib/conversationStore'

// Chatbot configuration (can be set via install or environment)
interface ChatConfig {
  systemPrompt: string
  responseStyle: 'formal' | 'balanced' | 'casual'
  responseLength: 'concise' | 'balanced' | 'detailed'
  showSources: boolean
  chatbotName: string
}

// Get configuration from environment or defaults
function getChatConfig(): ChatConfig {
  return {
    systemPrompt: process.env.CHATBOT_SYSTEM_PROMPT || 
      'You are a helpful and friendly AI assistant. Answer questions accurately based on the provided context. If you don\'t know the answer, say so honestly.',
    responseStyle: (process.env.CHATBOT_RESPONSE_STYLE as ChatConfig['responseStyle']) || 'balanced',
    responseLength: (process.env.CHATBOT_RESPONSE_LENGTH as ChatConfig['responseLength']) || 'balanced',
    showSources: process.env.CHATBOT_SHOW_SOURCES === 'true',
    chatbotName: process.env.CHATBOT_NAME || 'AI Assistant'
  }
}

// Build style instructions based on config
function getStyleInstructions(config: ChatConfig): string {
  let instructions = ''

  // Response style
  switch (config.responseStyle) {
    case 'formal':
      instructions += 'Use professional, formal language. Avoid contractions and casual expressions. '
      break
    case 'casual':
      instructions += 'Be friendly and conversational. Use a warm, approachable tone. '
      break
    default:
      instructions += 'Use a balanced, professional yet approachable tone. '
  }

  // Response length
  switch (config.responseLength) {
    case 'concise':
      instructions += 'Keep responses brief and to the point. Use short paragraphs and bullet points when appropriate. '
      break
    case 'detailed':
      instructions += 'Provide comprehensive, detailed responses with examples and explanations when helpful. '
      break
    default:
      instructions += 'Provide appropriately detailed responses based on the question complexity. '
  }

  return instructions
}

// Format sources for display
interface Source {
  title: string
  url: string
  similarity: number
}

function formatSourcesForResponse(sources: Source[]): string {
  if (sources.length === 0) return ''

  let formatted = '\n\n---\n📚 **Sources:**\n'
  sources.forEach((source, i) => {
    const confidence = Math.round(source.similarity * 100)
    const url = source.url ? ` ([link](${source.url}))` : ''
    formatted += `${i + 1}. **${source.title}**${url} _(${confidence}% match)_\n`
  })

  return formatted
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, sessionId = 'default', clearHistory = false } = body
    
    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 })
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return NextResponse.json({ reply: 'API key not configured' }, { status: 500 })
    }

    // Get chatbot configuration
    const config = getChatConfig()

    console.log(`[${new Date().toISOString()}] Chat request from session ${sessionId}:`, message)

    // Handle clear history request
    if (clearHistory) {
      conversationStore.clearConversation(sessionId)
      return NextResponse.json({ 
        reply: '🔄 Conversation cleared! How can I help you?',
        sources: []
      })
    }

    // Search for relevant content in vector store
    const relevantDocs = await vectorStore.search(message, GEMINI_API_KEY, 5)
    
    // Build context from relevant documents
    let context = ''
    const sources: Source[] = []

    if (relevantDocs.length > 0) {
      const relevantResults = relevantDocs.filter(doc => doc.similarity > 0.25)
      
      if (relevantResults.length > 0) {
        context = '\n\n--- KNOWLEDGE BASE CONTEXT ---\n'
        relevantResults.forEach((doc, i) => {
          context += `\n[Document ${i + 1}: ${doc.title}]\n${doc.content}\n`
          sources.push({
            title: doc.title,
            url: doc.url,
            similarity: doc.similarity
          })
        })
        context += '\n--- END OF CONTEXT ---\n'
      }
    }

    // Get conversation history
    const conversationHistory = conversationStore.getFormattedHistory(sessionId)

    // Build the complete prompt
    const styleInstructions = getStyleInstructions(config)
    
    const systemPrompt = `${config.systemPrompt}

${styleInstructions}

IMPORTANT INSTRUCTIONS:
- Always prioritize information from the KNOWLEDGE BASE CONTEXT when available
- If the context doesn't contain relevant information, you may use your general knowledge but mention this
- Stay consistent with previous conversation context when provided
- Be accurate and helpful`

    const fullPrompt = `SYSTEM: ${systemPrompt}
${conversationHistory}
${context}

USER QUESTION: ${message}

Please provide a helpful response based on the context above.`

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`

    const payload = {
      contents: [{
        parts: [{
          text: fullPrompt
        }]
      }],
      generationConfig: {
        temperature: config.responseStyle === 'casual' ? 0.8 : config.responseStyle === 'formal' ? 0.3 : 0.5,
        maxOutputTokens: config.responseLength === 'concise' ? 500 : config.responseLength === 'detailed' ? 2000 : 1000
      }
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY
      },
      body: JSON.stringify(payload)
    })

    const data = await response.json()

    if (data.error) {
      console.error('Gemini API error:', data.error)
      if (data.error.code === 429) {
        return NextResponse.json({ 
          reply: '⚠️ API quota exceeded. Please try again later.',
          sources: []
        })
      }
      return NextResponse.json({ 
        reply: `Error: ${data.error.message || 'API Error'}`,
        sources: []
      })
    }

    let reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I couldn\'t generate a response.'
    
    // Store conversation for context
    conversationStore.addMessage(sessionId, 'user', message)
    conversationStore.addMessage(sessionId, 'assistant', reply)

    // Add sources to reply if enabled
    if (config.showSources && sources.length > 0) {
      reply += formatSourcesForResponse(sources)
    }

    console.log(`✅ Generated reply for session ${sessionId}`)
    
    return NextResponse.json({ 
      reply,
      sources: config.showSources ? sources : [],
      sessionId,
      config: {
        name: config.chatbotName,
        style: config.responseStyle,
        length: config.responseLength
      }
    })

  } catch (error: any) {
    console.error('Chat error:', error)
    return NextResponse.json({ 
      reply: 'Sorry, something went wrong. Please try again.',
      sources: []
    }, { status: 500 })
  }
}

// GET endpoint to retrieve chat configuration
export async function GET() {
  const config = getChatConfig()
  const stats = conversationStore.getStats()
  
  return NextResponse.json({
    config: {
      name: config.chatbotName,
      style: config.responseStyle,
      length: config.responseLength,
      showSources: config.showSources
    },
    stats
  })
}
