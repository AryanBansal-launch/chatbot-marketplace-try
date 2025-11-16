import fetch from 'node-fetch'
import vectorStore from './vectorStore.js'

/**
 * Contentstack Sync Module
 * Handles initial content sync and ongoing updates from Contentstack
 */

class ContentstackSync {
  constructor() {
    this.apiKey = null
    this.deliveryToken = null
    this.environment = 'production'
    this.baseUrl = 'https://cdn.contentstack.io/v3'
  }

  /**
   * Initialize with Stack credentials
   * These would be obtained when the app is installed
   */
  initialize(config) {
    this.apiKey = config.apiKey
    this.deliveryToken = config.deliveryToken
    this.environment = config.environment || 'production'
    this.baseUrl = config.region === 'EU' 
      ? 'https://eu-cdn.contentstack.io/v3'
      : 'https://cdn.contentstack.io/v3'
  }

  /**
   * Fetch all content types from the Stack
   */
  async getContentTypes() {
    const url = `${this.baseUrl}/content_types`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey,
        'access_token': this.deliveryToken
      }
    })
    
    const data = await response.json()
    return data.content_types || []
  }

  /**
   * Fetch all entries for a specific content type
   */
  async getEntries(contentTypeUid, locale = 'en-us') {
    const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey,
        'access_token': this.deliveryToken
      },
      query: {
        locale,
        include_count: true
      }
    })
    
    const data = await response.json()
    return data.entries || []
  }

  /**
   * Extract meaningful text content from an entry
   */
  extractContent(entry) {
    let content = []
    
    // Common text fields
    const textFields = ['description', 'body', 'content', 'text', 'summary', 'excerpt']
    textFields.forEach(field => {
      if (entry[field]) {
        if (typeof entry[field] === 'string') {
          content.push(entry[field])
        } else if (typeof entry[field] === 'object') {
          // Handle rich text editor content
          content.push(JSON.stringify(entry[field]))
        }
      }
    })

    // Recursively find long text in nested fields
    Object.keys(entry).forEach(key => {
      if (typeof entry[key] === 'string' && 
          entry[key].length > 50 && 
          !['uid', '_id', 'locale', 'created_at', 'updated_at'].includes(key)) {
        content.push(entry[key])
      }
    })
    
    return content.join('\n\n').substring(0, 5000)
  }

  /**
   * Convert a Contentstack entry to our document format
   */
  entryToDocument(entry, contentType) {
    return {
      id: entry.uid,
      title: entry.title || entry.name || 'Untitled',
      content: this.extractContent(entry),
      url: entry.url || entry.slug || '',
      metadata: {
        content_type: contentType,
        locale: entry.locale || 'en-us',
        created_at: entry.created_at,
        updated_at: entry.updated_at,
        tags: entry.tags || []
      }
    }
  }

  /**
   * Perform initial sync of all content from the Stack
   * This should be called when the app is first installed
   */
  async performInitialSync(geminiApiKey) {
    console.log('🔄 Starting initial content sync from Contentstack...')
    
    if (!this.apiKey || !this.deliveryToken) {
      throw new Error('Contentstack credentials not configured')
    }

    try {
      // Get all content types
      const contentTypes = await this.getContentTypes()
      console.log(`📚 Found ${contentTypes.length} content types`)

      let totalIndexed = 0
      let totalFailed = 0

      // For each content type, fetch and index entries
      for (const contentType of contentTypes) {
        const uid = contentType.uid
        
        // Skip system content types
        if (uid.startsWith('sys_')) {
          continue
        }

        console.log(`📝 Processing content type: ${uid}`)

        try {
          const entries = await this.getEntries(uid)
          console.log(`  Found ${entries.length} entries`)

          // Index each entry
          for (const entry of entries) {
            const document = this.entryToDocument(entry, uid)
            
            if (document.content.trim()) {
              const success = await vectorStore.addDocument(document, geminiApiKey)
              if (success) {
                totalIndexed++
              } else {
                totalFailed++
              }
            }
          }
        } catch (error) {
          console.error(`  ❌ Error processing content type ${uid}:`, error.message)
          totalFailed++
        }
      }

      console.log(`✅ Initial sync complete!`)
      console.log(`   Indexed: ${totalIndexed} documents`)
      console.log(`   Failed: ${totalFailed} documents`)

      return {
        success: true,
        indexed: totalIndexed,
        failed: totalFailed
      }

    } catch (error) {
      console.error('❌ Initial sync failed:', error)
      throw error
    }
  }

  /**
   * Sync a single entry (for incremental updates via webhook)
   */
  async syncEntry(entryUid, contentTypeUid, geminiApiKey) {
    console.log(`🔄 Syncing entry ${entryUid} from content type ${contentTypeUid}`)
    
    const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries/${entryUid}`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey,
        'access_token': this.deliveryToken
      }
    })

    const data = await response.json()
    const entry = data.entry

    if (entry) {
      const document = this.entryToDocument(entry, contentTypeUid)
      return await vectorStore.addDocument(document, geminiApiKey)
    }

    return false
  }
}

// Create singleton instance
const contentstackSync = new ContentstackSync()

export default contentstackSync

