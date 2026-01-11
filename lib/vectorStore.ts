// Upstash Vector-based store with cloud persistence
import { Index } from '@upstash/vector'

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
  private index: Index | null = null
  private useUpstash: boolean = false

  constructor() {
    this.initializeUpstash()
  }

  private initializeUpstash() {
    const upstashUrl = process.env.UPSTASH_VECTOR_REST_URL
    const upstashToken = process.env.UPSTASH_VECTOR_REST_TOKEN

    if (upstashUrl && upstashToken) {
      try {
        this.index = new Index({
          url: upstashUrl,
          token: upstashToken
        })
        this.useUpstash = true
        console.log('✅ Upstash Vector initialized')
      } catch (error) {
        console.error('Failed to initialize Upstash Vector:', error)
        this.useUpstash = false
      }
    } else {
      console.warn('⚠️  Upstash Vector not configured. Set UPSTASH_VECTOR_REST_URL and UPSTASH_VECTOR_REST_TOKEN')
      this.useUpstash = false
    }
  }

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
      
      // Check for API errors
      if (data?.error) {
        console.error('Gemini Embedding API error:', data.error.message || data.error)
        
        // If rate limited, wait and retry once
        if (data.error.code === 429 || data.error.message?.includes('quota')) {
          console.log('⏳ Rate limited, waiting 5 seconds before retry...')
          await new Promise(resolve => setTimeout(resolve, 5000))
          
          const retryResponse = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: {
                parts: [{ text }]
              }
            })
          })
          const retryData = await retryResponse.json()
          
          if (retryData?.embedding?.values) {
            console.log('✅ Retry successful')
            return retryData.embedding.values
          }
          console.error('❌ Retry also failed:', retryData?.error?.message || 'Unknown error')
        }
        return null
      }
      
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

    if (this.useUpstash && this.index) {
      try {
        // Upsert to Upstash Vector
        await this.index.upsert({
          id,
          vector: embedding,
          metadata: {
            title,
            content,
            url,
            ...metadata,
            timestamp: new Date().toISOString()
          }
        })
        console.log(`✅ Upstash: Added/Updated document: ${id}`)
        return true
      } catch (error) {
        console.error('Upstash upsert error:', error)
        return false
      }
    } else {
      console.error('❌ Upstash Vector not configured')
      return false
    }
  }

  // Search for similar documents
  async search(query: string, apiKey: string, topK: number = 3): Promise<SearchResult[]> {
    if (!this.useUpstash || !this.index) {
      console.log('❌ Upstash Vector not configured')
      return []
    }

    console.log(`🔍 Searching Upstash for: "${query}"`)
    const queryEmbedding = await this.generateEmbedding(query, apiKey)
    
    if (!queryEmbedding) {
      console.error('Failed to generate query embedding')
      return []
    }

    try {
      // Query Upstash Vector
      const results = await this.index.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true
      })

      console.log(`✅ Found ${results.length} relevant documents from Upstash`)

      // Transform Upstash results to our SearchResult format
      const searchResults: SearchResult[] = results.map((result: any) => {
        const metadata = result.metadata || {}
        return {
          id: result.id,
          title: metadata.title || 'Untitled',
          content: metadata.content || '',
          url: metadata.url || '',
          metadata: metadata,
          similarity: result.score,
          timestamp: metadata.timestamp
        }
      })

      searchResults.forEach((doc, i) => {
        console.log(`  ${i + 1}. ${doc.title} (similarity: ${doc.similarity.toFixed(3)})`)
      })

      return searchResults
    } catch (error) {
      console.error('Upstash search error:', error)
      return []
    }
  }

  // Delete document by ID
  async deleteDocument(id: string): Promise<boolean> {
    if (!this.useUpstash || !this.index) {
      console.log('❌ Upstash Vector not configured')
      return false
    }

    try {
      await this.index.delete(id)
      console.log(`✅ Deleted document from Upstash: ${id}`)
      return true
    } catch (error) {
      console.error('Upstash delete error:', error)
      return false
    }
  }

  // Get stats
  async getStats() {
    if (!this.useUpstash || !this.index) {
      return {
        documentCount: 0,
        configured: false
      }
    }

    try {
      const info = await this.index.info()
      return {
        documentCount: info.vectorCount || 0,
        dimension: info.dimension || 0,
        configured: true
      }
    } catch (error) {
      console.error('Upstash info error:', error)
      return {
        documentCount: 0,
        configured: false
      }
    }
  }
}

// Create singleton instance
const vectorStore = new VectorStore()

export default vectorStore
export type { Document, SearchResult }

