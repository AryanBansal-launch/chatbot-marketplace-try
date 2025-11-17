// In-memory vector store (for production, use Pinecone, Weaviate, etc.)

interface Document {
  id: string
  title: string
  content: string
  url: string
  metadata: Record<string, any>
  embedding?: number[]
  timestamp?: string
}

interface SearchResult extends Document {
  similarity: number
}

class VectorStore {
  private documents: Document[] = []

  // Generate embedding using Gemini API
  async generateEmbedding(text: string, apiKey: string): Promise<number[] | null> {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: {
            parts: [{ text }]
          }
        })
      })
      
      const data = await response.json()
      return data?.embedding?.values || null
    } catch (error) {
      console.error('Error generating embedding:', error)
      return null
    }
  }

  // Calculate cosine similarity between two vectors
  cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0
    
    let dotProduct = 0
    let normA = 0
    let normB = 0
    
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  // Add document to vector store
  async addDocument(doc: Document, apiKey: string): Promise<boolean> {
    const { id, title, content, url, metadata = {} } = doc
    
    // Combine title and content for better context
    const textToEmbed = `${title || ''}\n\n${content || ''}`.trim()
    
    if (!textToEmbed) {
      console.log('Skipping empty document')
      return false
    }

    console.log(`Generating embedding for: ${title || 'Untitled'}`)
    const embedding = await this.generateEmbedding(textToEmbed, apiKey)
    
    if (!embedding) {
      console.error('Failed to generate embedding')
      return false
    }

    // Store document with its embedding
    const existingIndex = this.documents.findIndex(d => d.id === id)
    const document: Document = {
      id,
      title,
      content,
      url,
      metadata,
      embedding,
      timestamp: new Date().toISOString()
    }

    if (existingIndex >= 0) {
      this.documents[existingIndex] = document
      console.log(`Updated document: ${id}`)
    } else {
      this.documents.push(document)
      console.log(`Added new document: ${id}`)
    }

    return true
  }

  // Search for similar documents
  async search(query: string, apiKey: string, topK: number = 3): Promise<SearchResult[]> {
    if (this.documents.length === 0) {
      console.log('No documents in vector store')
      return []
    }

    console.log(`Searching for: "${query}"`)
    const queryEmbedding = await this.generateEmbedding(query, apiKey)
    
    if (!queryEmbedding) {
      console.error('Failed to generate query embedding')
      return []
    }

    // Calculate similarity scores
    const results: SearchResult[] = this.documents.map(doc => ({
      ...doc,
      similarity: this.cosineSimilarity(queryEmbedding, doc.embedding || [])
    }))

    // Sort by similarity and return top K
    results.sort((a, b) => b.similarity - a.similarity)
    const topResults = results.slice(0, topK)

    console.log(`Found ${topResults.length} relevant documents:`)
    topResults.forEach((doc, i) => {
      console.log(`  ${i + 1}. ${doc.title} (similarity: ${doc.similarity.toFixed(3)})`)
    })

    return topResults
  }

  // Delete document by ID
  deleteDocument(id: string): boolean {
    const index = this.documents.findIndex(d => d.id === id)
    if (index >= 0) {
      this.documents.splice(index, 1)
      console.log(`Deleted document: ${id}`)
      return true
    }
    return false
  }

  // Get stats
  getStats() {
    return {
      totalDocuments: this.documents.length,
      documents: this.documents.map(d => ({
        id: d.id,
        title: d.title,
        timestamp: d.timestamp
      }))
    }
  }
}

// Create singleton instance
const vectorStore = new VectorStore()

export default vectorStore
export type { Document, SearchResult }

