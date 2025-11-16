import fetch from 'node-fetch'
import vectorStore from './vectorStore.js'

/**
 * Serverless chat endpoint with content-aware responses
 * Uses vector search to find relevant context from knowledge base
 */
export default async function (req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  
  const { message } = req.body
  if (!message) return res.status(400).json({ error: 'Missing message' })

  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ reply: 'API key not configured' })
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

    const payload = {
      contents: [{
        parts: [{
          text: enhancedMessage
        }]
      }]
    }

    const r = await fetch(url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY
      },
      body: JSON.stringify(payload)
    })

    const j = await r.json()

    if (j.error) {
      console.error('Gemini API error:', j.error)
      const errorMsg = j.error.message || 'API Error'
      if (j.error.code === 429) {
        return res.json({ reply: '⚠️ API quota exceeded. Please try again later.' })
      }
      return res.json({ reply: `Error: ${errorMsg}` })
    }

    const reply = j?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(j)
    return res.status(200).json({ reply })

  } catch (err) {
    console.error('Chat error:', err)
    return res.status(500).json({ reply: 'Sorry, something went wrong.' })
  }
}
