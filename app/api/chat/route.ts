import { NextRequest, NextResponse } from 'next/server'
import vectorStore from '@/lib/vectorStore'

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json()
    
    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 })
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return NextResponse.json({ reply: 'API key not configured' }, { status: 500 })
    }

    console.log(`[${new Date().toISOString()}] Chat request:`, message)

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
          reply: '⚠️ API quota exceeded. Please try again later.' 
        })
      }
      return NextResponse.json({ 
        reply: `Error: ${data.error.message || 'API Error'}` 
      })
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data)
    console.log('Successfully generated reply')
    
    return NextResponse.json({ reply })

  } catch (error: any) {
    console.error('Chat error:', error)
    return NextResponse.json({ 
      reply: 'Sorry, something went wrong.' 
    }, { status: 500 })
  }
}

