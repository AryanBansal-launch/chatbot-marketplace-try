# AI-Powered Chatbot (Next.js) 🤖

> **⚠️ This app has been converted to Next.js!**  
> **See [README-NEXTJS.md](README-NEXTJS.md) for the complete guide.**  
> **Quick start: [QUICK-START.md](QUICK-START.md)**

A beautiful, content-aware chatbot powered by Google Gemini AI with vector-based knowledge retrieval. Built with **Next.js 14** for seamless deployment on Contentstack Launch.

## ✨ Features

- 🎨 **Beautiful Modern UI** - Gradient design with smooth animations
- 🤖 **AI-Powered** - Uses Google Gemini 2.0 Flash for intelligent responses
- 🧠 **Content-Aware** - Vector search for context-aware answers based on your knowledge base
- 📝 **Rich Text Formatting** - Supports markdown, code blocks, lists, and more
- 🔌 **Webhook Integration** - Auto-indexes content from Contentstack or custom sources
- 💬 **Floating Widget** - Easy-to-integrate chatbot widget for any website
- 📱 **Responsive Design** - Works great on desktop and mobile

## 🚀 Quick Start (Next.js)

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment

Create `.env.local`:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Get your free API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 3. Run Development Server

```bash
npm run dev
```

### 4. Access the App

- **Dashboard**: `http://localhost:3000`
- **Chat UI**: `http://localhost:3000/chat-ui`

**For complete setup instructions, see [QUICK-START.md](QUICK-START.md)**

## 🧠 Content-Aware Features

### How It Works: Contentstack Integration

The chatbot gets its knowledge in two ways:

#### 1. **Initial Sync** (When App is Installed)
```
App Installed → /api/install → Store Stack credentials → /api/sync → Pull ALL content → Generate embeddings → Index in vector store
```

#### 2. **Ongoing Updates** (Via Webhooks)
```
Content Published → Webhook fires → /api/webhook → Generate embedding → Update vector store
```

### Setup Contentstack Integration

When you install the app in your Stack:

1. **Configure the app** with your Stack credentials:
```bash
curl -X POST http://localhost:3000/api/install \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "your_stack_api_key",
    "delivery_token": "your_delivery_token",
    "environment": "production",
    "region": "US"
  }'
```

2. **Trigger initial sync** to index all existing content:
```bash
curl -X POST http://localhost:3000/api/sync
```

3. **Set up webhooks** in Contentstack to auto-update on content changes:
   - Go to Settings → Webhooks
   - Add webhook URL: `https://your-app-url.com/api/webhook`
   - Select events: `entry.create`, `entry.update`, `entry.delete`

### Manual Content Addition (For Testing)

You can also manually add content without Contentstack:

```bash
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Your Document Title",
    "content": "Your document content here...",
    "url": "/path/to/page",
    "id": "unique-doc-id"
  }'
```

### Test with Sample Data

Run the test script to add sample documents:

```bash
chmod +x test-webhook.sh
./test-webhook.sh
```

### Check Knowledge Base

View what's in the vector store:

```bash
curl http://localhost:3000/api/knowledge
```

### Delete a Document

```bash
curl -X DELETE http://localhost:3000/api/knowledge/document-id
```

## 📡 API Endpoints

### Chat
- `POST /api/chat` - Send a chat message (automatically searches vector store for context)

### Content Management
- `POST /api/webhook` - Index content into knowledge base (manual or from webhooks)
- `GET /api/knowledge` - Get vector store statistics
- `DELETE /api/knowledge/:id` - Delete a document from vector store

### Contentstack Integration
- `POST /api/install` - Configure Stack credentials (called on app installation)
- `POST /api/sync` - Trigger full content sync from Contentstack
- `GET /api/config` - Get current configuration and stats

## 📂 Architecture & File Structure

### Where the Logic Lives

```
api/
├── vectorStore.js          # Vector DB with embeddings (cosine similarity search)
├── contentstack-sync.js    # Contentstack API integration & initial sync logic
├── webhook.js              # Serverless webhook handler (for Contentstack Launch)
├── server_local.js         # Local dev server with all endpoints
└── chat.js                 # Standalone chat API (for serverless deployment)

src/
├── chat-ui/
│   ├── ChatUI.jsx          # Chat interface component
│   └── chat.css            # Beautiful styling with markdown support
└── dashboard/
    ├── Dashboard.jsx       # Widget installation dashboard
    └── dashboard.css       # Dashboard styling

public/
└── chatbot-widget.js       # Embeddable widget (adds floating chat button)
```

### Content Flow

```
┌─────────────────┐
│  Contentstack   │
│     Stack       │
└────────┬────────┘
         │
         │ 1. App Installed
         ├─────────────────> POST /api/install
         │                   (stores credentials)
         │
         │ 2. Initial Sync
         ├─────────────────> POST /api/sync
         │                   (pulls all content)
         │                   ↓
         │                   contentstack-sync.js
         │                   ↓
         │                   vectorStore.addDocument()
         │
         │ 3. Ongoing Updates
         ├─────────────────> POST /api/webhook
         │                   (content changes)
         │                   ↓
         │                   Generate embedding
         │                   ↓
         │                   vectorStore.addDocument()
         │
         │ 4. User Asks Question
         ├─────────────────> POST /api/chat
                             ↓
                       vectorStore.search()
                             ↓
                       Find relevant docs
                             ↓
                       Add to Gemini prompt
                             ↓
                       Context-aware response!
```

## 🎨 Customization

### Change Colors

Edit the gradients in:
- `src/chat-ui/chat.css` - Chat UI styling
- `src/dashboard/dashboard.css` - Dashboard styling

### Modify Widget

Edit `public/chatbot-widget.js` to customize the floating widget appearance and behavior.

## 📦 Deployment

### Contentstack Launch / App Hosting

1. Upload `manifest/app.json` and the `app/` folder to Developer Hub → App Hosting
2. Upload `public/*` and `api/*` to Launch as serverless functions
3. Update `public/chatbot-widget.js` with your deployment URL
4. Install the app into your Stack and copy the widget snippet

### Environment Variables

Ensure `GEMINI_API_KEY` is set in your deployment environment.

## 🛠 Tech Stack

- **Frontend**: React, Vite
- **Backend**: Express.js (Node.js)
- **AI**: Google Gemini 2.0 Flash
- **Vector Search**: Gemini Embeddings API
- **Styling**: Modern CSS with gradients and animations

## 📝 How It Works

1. **Content Indexing**: Webhooks receive content and generate embeddings using Gemini
2. **Vector Storage**: Content is stored with embeddings in an in-memory vector store
3. **Semantic Search**: User questions are embedded and matched against stored content
4. **Context-Aware Responses**: Relevant content is added to prompts for accurate answers
5. **Rich Formatting**: Responses are formatted with markdown support

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

## 📚 Documentation

This README contains the core features and setup. For detailed Next.js-specific documentation:

- **[QUICK-START.md](QUICK-START.md)** - Get running in 5 minutes ⚡
- **[README-NEXTJS.md](README-NEXTJS.md)** - Complete Next.js guide 📖
- **[MIGRATION-TO-NEXTJS.md](MIGRATION-TO-NEXTJS.md)** - Migration details 🔄

## 🚀 Why Next.js?

This app was converted from Vite + Express to **Next.js 14** for:
- ✅ **Simpler deployment** - One deploy instead of two
- ✅ **Launch optimized** - Auto-detected by Contentstack Launch
- ✅ **Built-in API routes** - No separate backend server needed
- ✅ **Better performance** - Optimized builds and faster development
- ✅ **TypeScript support** - Type safety out of the box

See [MIGRATION-TO-NEXTJS.md](MIGRATION-TO-NEXTJS.md) for details.

## 📄 License

MIT License
