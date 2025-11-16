import vectorStore from './vectorStore.js'
import dotenv from 'dotenv'

dotenv.config()

export default async function (req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')

  console.log('Received webhook:', JSON.stringify(req.body).substring(0, 1000))

  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY not configured')
      return res.status(500).json({ status: 'error', message: 'API key not configured' })
    }

    // Parse Contentstack webhook payload
    const { event, data } = req.body
    
    if (!data) {
      console.log('No data in webhook payload')
      return res.status(200).json({ status: 'ok', message: 'No data to process' })
    }

    // Extract content information
    const entry = data.entry || data
    const document = {
      id: entry.uid || entry._id || `doc-${Date.now()}`,
      title: entry.title || entry.name || 'Untitled',
      content: extractContent(entry),
      url: entry.url || entry.slug || '',
      metadata: {
        content_type: data.content_type?.uid || 'unknown',
        locale: entry.locale || 'en-us',
        event: event || 'unknown',
        updated_at: entry.updated_at || new Date().toISOString()
      }
    }

    // Handle delete events
    if (event === 'entry.delete' || event === 'delete') {
      vectorStore.deleteDocument(document.id)
      return res.status(200).json({ 
        status: 'ok', 
        action: 'deleted',
        documentId: document.id 
      })
    }

    // Index document into vector store
    const success = await vectorStore.addDocument(document, GEMINI_API_KEY)
    
    if (success) {
      return res.status(200).json({ 
        status: 'ok', 
        action: 'indexed',
        documentId: document.id,
        title: document.title
      })
    } else {
      return res.status(500).json({ 
        status: 'error', 
        message: 'Failed to index document' 
      })
    }

  } catch (error) {
    console.error('Webhook processing error:', error)
    return res.status(500).json({ 
      status: 'error', 
      message: error.message 
    })
  }
}

// Extract text content from entry
function extractContent(entry) {
  let content = []
  
  // Common content fields
  if (entry.description) content.push(entry.description)
  if (entry.body) content.push(entry.body)
  if (entry.content) content.push(entry.content)
  if (entry.text) content.push(entry.text)
  if (entry.summary) content.push(entry.summary)
  
  // Rich text fields (simplified extraction)
  if (entry.rich_text) {
    content.push(JSON.stringify(entry.rich_text))
  }
  
  // Recursively extract text from nested objects
  Object.keys(entry).forEach(key => {
    if (typeof entry[key] === 'string' && entry[key].length > 50 && key !== 'uid' && key !== '_id') {
      content.push(entry[key])
    }
  })
  
  return content.join('\n\n').substring(0, 5000) // Limit to 5000 chars
}
