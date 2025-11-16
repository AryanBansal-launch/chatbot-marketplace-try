import express from 'express'
import path from 'path'
import dotenv from 'dotenv'
import fetch from 'node-fetch'
import vectorStore from './vectorStore.js'
import contentstackSync from './contentstack-sync.js'

dotenv.config()

const app = express()
app.use(express.json())

app.use('/', express.static(path.join(process.cwd(), 'app')))
app.use('/chatbot-widget.js', express.static(path.join(process.cwd(), 'public', 'chatbot-widget.js')))

// API routes
app.post('/api/chat', async (req, res) => {
  const { message } = req.body
  console.log(`[${new Date().toISOString()}] Received chat request:`, message)
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ reply: 'GEMINI_API_KEY is not configured. Please add it to your .env file.' })
    }

    // Search for relevant content in vector store
    const relevantDocs = await vectorStore.search(message, GEMINI_API_KEY, 3)
    
    // Build context from relevant documents
    let context = ''
    if (relevantDocs.length > 0 && relevantDocs[0].similarity > 0.3) {
      context = '\n\nRelevant information from the knowledge base:\n\n'
      relevantDocs.forEach((doc, i) => {
        if (doc.similarity > 0.3) {
          context += `--- Document ${i + 1}: ${doc.title} ---\n${doc.content}\n\n`
        }
      })
    }

    // Build enhanced prompt with context
    const enhancedMessage = context 
      ? `${message}\n${context}\nPlease answer the question using the information provided above when relevant.`
      : message

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`
    console.log('Making request to Gemini API...')
    const payload = {
      contents: [{
        parts: [{
          text: enhancedMessage
        }]
      }]
    }
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' , 'X-goog-api-key': GEMINI_API_KEY}, body: JSON.stringify(payload) })
    const j = await r.json()
    console.log('Gemini API response status:', r.status)
    
    if (j.error) {
      console.error('Gemini API error:', j.error)
      const errorMsg = j.error.message || 'API Error'
      if (j.error.code === 429) {
        return res.json({ reply: '⚠️ API quota exceeded. Please wait a few minutes or create a new API key at https://aistudio.google.com/app/apikey' })
      }
      return res.json({ reply: `Error: ${errorMsg}` })
    }
    
    const reply = j?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(j)
    console.log('Successfully generated reply')
    res.json({ reply })
  } catch (e) {
    console.error('Server error:', e)
    res.status(500).json({ reply: 'error' })
  }
})

// Webhook endpoint for content indexing
app.post('/api/webhook', async (req, res) => {
  console.log('webhook received:', JSON.stringify(req.body).substring(0, 500))
  
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ status: 'error', message: 'API key not configured' })
    }

    const { event, data, content, title, id, url } = req.body
    
    // Support both Contentstack webhook format and simple format
    let document
    if (data) {
      // Contentstack format
      const entry = data.entry || data
      document = {
        id: entry.uid || entry._id || `doc-${Date.now()}`,
        title: entry.title || entry.name || 'Untitled',
        content: extractContent(entry),
        url: entry.url || entry.slug || '',
        metadata: {
          content_type: data.content_type?.uid || 'unknown',
          event: event || 'unknown'
        }
      }
    } else if (content && title) {
      // Simple format for testing
      document = {
        id: id || `doc-${Date.now()}`,
        title,
        content,
        url: url || '',
        metadata: { event: event || 'manual' }
      }
    } else {
      return res.status(400).json({ status: 'error', message: 'Invalid payload' })
    }

    // Handle delete events
    if (event === 'entry.delete' || event === 'delete') {
      vectorStore.deleteDocument(document.id)
      return res.json({ status: 'ok', action: 'deleted', documentId: document.id })
    }

    // Index document
    const success = await vectorStore.addDocument(document, GEMINI_API_KEY)
    
    if (success) {
      return res.json({ 
        status: 'ok', 
        action: 'indexed', 
        documentId: document.id,
        title: document.title
      })
    } else {
      return res.status(500).json({ status: 'error', message: 'Failed to index' })
    }
  } catch (error) {
    console.error('Webhook error:', error)
    return res.status(500).json({ status: 'error', message: error.message })
  }
})

// Get vector store stats
app.get('/api/knowledge', (req, res) => {
  const stats = vectorStore.getStats()
  res.json(stats)
})

// Delete document from vector store
app.delete('/api/knowledge/:id', (req, res) => {
  const { id } = req.params
  const success = vectorStore.deleteDocument(id)
  if (success) {
    res.json({ status: 'ok', message: 'Document deleted' })
  } else {
    res.status(404).json({ status: 'error', message: 'Document not found' })
  }
})

// Helper function to extract content
function extractContent(entry) {
  let content = []
  if (entry.description) content.push(entry.description)
  if (entry.body) content.push(entry.body)
  if (entry.content) content.push(entry.content)
  if (entry.text) content.push(entry.text)
  if (entry.summary) content.push(entry.summary)
  return content.join('\n\n').substring(0, 5000)
}

// ========================================
// Contentstack Integration Endpoints
// ========================================

/**
 * POST /api/install
 * Called when the app is installed in a Stack
 * Receives Stack credentials and triggers initial sync
 */
app.post('/api/install', async (req, res) => {
  console.log('📦 App installation initiated')
  
  try {
    const { 
      api_key, 
      delivery_token, 
      environment = 'production',
      region = 'US'
    } = req.body

    if (!api_key || !delivery_token) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Missing required credentials: api_key and delivery_token' 
      })
    }

    // Initialize Contentstack sync with credentials
    contentstackSync.initialize({
      apiKey: api_key,
      deliveryToken: delivery_token,
      environment,
      region
    })

    // Store credentials in environment (in production, use a database)
    process.env.CS_API_KEY = api_key
    process.env.CS_DELIVERY_TOKEN = delivery_token
    process.env.CS_ENVIRONMENT = environment
    process.env.CS_REGION = region

    res.json({ 
      status: 'ok', 
      message: 'App installed successfully. Use /api/sync to perform initial content sync.' 
    })

  } catch (error) {
    console.error('Installation error:', error)
    res.status(500).json({ status: 'error', message: error.message })
  }
})

/**
 * POST /api/sync
 * Manually trigger a full content sync from Contentstack
 */
app.post('/api/sync', async (req, res) => {
  console.log('🔄 Manual sync requested')
  
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ 
        status: 'error', 
        message: 'GEMINI_API_KEY not configured' 
      })
    }

    // Check if Contentstack is configured
    if (process.env.CS_API_KEY && process.env.CS_DELIVERY_TOKEN) {
      // Re-initialize if needed
      contentstackSync.initialize({
        apiKey: process.env.CS_API_KEY,
        deliveryToken: process.env.CS_DELIVERY_TOKEN,
        environment: process.env.CS_ENVIRONMENT || 'production',
        region: process.env.CS_REGION || 'US'
      })

      // Perform sync
      const result = await contentstackSync.performInitialSync(GEMINI_API_KEY)
      
      res.json({ 
        status: 'ok', 
        message: 'Sync completed',
        ...result
      })
    } else {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Contentstack not configured. Call /api/install first with Stack credentials.' 
      })
    }

  } catch (error) {
    console.error('Sync error:', error)
    res.status(500).json({ status: 'error', message: error.message })
  }
})

/**
 * GET /api/config
 * Get current configuration status
 */
app.get('/api/config', (req, res) => {
  const stats = vectorStore.getStats()
  const contentstackConfigured = !!(process.env.CS_API_KEY && process.env.CS_DELIVERY_TOKEN)
  
  res.json({
    gemini: {
      configured: !!process.env.GEMINI_API_KEY
    },
    contentstack: {
      configured: contentstackConfigured,
      environment: process.env.CS_ENVIRONMENT || null,
      region: process.env.CS_REGION || null
    },
    vectorStore: stats
  })
})

// SPA fallback: serve index.html for all other routes (client-side routing)
app.get('*', (req, res) => {
  res.sendFile(path.join(process.cwd(), 'app', 'index.html'))
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`Local server running on http://localhost:${PORT}`))
