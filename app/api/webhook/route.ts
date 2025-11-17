import { NextRequest, NextResponse } from 'next/server'
import vectorStore from '@/lib/vectorStore'

// Helper function to extract content
function extractContent(entry: any): string {
  let content: string[] = []
  if (entry.description) content.push(entry.description)
  if (entry.body) content.push(entry.body)
  if (entry.content) content.push(entry.content)
  if (entry.text) content.push(entry.text)
  if (entry.summary) content.push(entry.summary)
  return content.join('\n\n').substring(0, 5000)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('webhook received:', JSON.stringify(body).substring(0, 500))
    
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return NextResponse.json({ 
        status: 'error', 
        message: 'API key not configured' 
      }, { status: 500 })
    }

    const { event, data, content, title, id, url } = body
    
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
      return NextResponse.json({ 
        status: 'error', 
        message: 'Invalid payload' 
      }, { status: 400 })
    }

    // Handle delete events
    if (event === 'entry.delete' || event === 'delete') {
      vectorStore.deleteDocument(document.id)
      return NextResponse.json({ 
        status: 'ok', 
        action: 'deleted', 
        documentId: document.id 
      })
    }

    // Index document
    const success = await vectorStore.addDocument(document, GEMINI_API_KEY)
    
    if (success) {
      return NextResponse.json({ 
        status: 'ok', 
        action: 'indexed', 
        documentId: document.id,
        title: document.title
      })
    } else {
      return NextResponse.json({ 
        status: 'error', 
        message: 'Failed to index' 
      }, { status: 500 })
    }
  } catch (error: any) {
    console.error('Webhook error:', error)
    return NextResponse.json({ 
      status: 'error', 
      message: error.message 
    }, { status: 500 })
  }
}

