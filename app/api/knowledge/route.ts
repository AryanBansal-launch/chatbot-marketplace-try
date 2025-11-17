import { NextRequest, NextResponse } from 'next/server'
import vectorStore from '@/lib/vectorStore'

// GET /api/knowledge - Get vector store stats
export async function GET(request: NextRequest) {
  const stats = await vectorStore.getStats()
  return NextResponse.json(stats)
}

// DELETE /api/knowledge?id=doc-id - Delete a document
export async function DELETE(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const id = searchParams.get('id')
  
  if (!id) {
    return NextResponse.json({ 
      status: 'error', 
      message: 'Missing id parameter' 
    }, { status: 400 })
  }

  const success = await vectorStore.deleteDocument(id)
  if (success) {
    return NextResponse.json({ 
      status: 'ok', 
      message: 'Document deleted' 
    })
  } else {
    return NextResponse.json({ 
      status: 'error', 
      message: 'Document not found' 
    }, { status: 404 })
  }
}

