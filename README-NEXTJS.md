# AI-Powered Chatbot (Next.js) 🤖

A beautiful, content-aware chatbot powered by Google Gemini AI with vector-based knowledge retrieval. Built with **Next.js 14** for seamless deployment on Contentstack Launch.

## ✨ Features

- 🎨 **Beautiful Modern UI** - Gradient design with smooth animations
- 🤖 **AI-Powered** - Uses Google Gemini 2.0 Flash for intelligent responses
- 🧠 **Content-Aware** - Vector search for context-aware answers based on your knowledge base
- 📝 **Rich Text Formatting** - Supports markdown, code blocks, lists, and more
- 🔌 **Webhook Integration** - Auto-indexes content from Contentstack
- 💬 **Floating Widget** - Easy-to-integrate chatbot widget for any website
- ⚡ **Next.js Optimized** - Built-in API routes, optimized for Launch deployment
- 📱 **Responsive Design** - Works great on desktop and mobile

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Google Gemini API key ([Get one free](https://aistudio.google.com/app/apikey))
- Contentstack account (for marketplace deployment)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env.local` file:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

- **Dashboard**: `http://localhost:3000`
- **Chat UI**: `http://localhost:3000/chat-ui`

### 4. Build for Production

```bash
npm run build
npm start
```

## 📡 API Routes

All API routes are built-in Next.js API routes (no separate backend needed!):

### Chat
- `POST /api/chat` - Send a chat message (automatically searches vector store for context)

### Content Management
- `POST /api/webhook` - Index content into knowledge base
- `GET /api/knowledge` - Get vector store statistics
- `DELETE /api/knowledge?id=doc-id` - Delete a document

### Contentstack Integration
- `POST /api/install` - Configure Stack credentials
- `POST /api/sync` - Trigger full content sync
- `GET /api/config` - Get current configuration
- `GET /api/health` - Health check

## 🌐 Deploy to Contentstack Launch

### Method 1: GitHub (Recommended)

1. **Push to GitHub**:
```bash
git init
git add .
git commit -m "Next.js chatbot app"
git remote add origin your-repo-url
git push -u origin main
```

2. **Create Launch Project**:
   - Go to Contentstack Launch
   - Click "Create Project"
   - Choose "Connect GitHub Repository"
   - Select your repository
   - Launch auto-detects Next.js! ✨

3. **Configure**:
   - Framework: Next.js (auto-detected)
   - Build Command: `npm run build`
   - Output Directory: `.next` (auto-configured)
   - Environment Variables: Add `GEMINI_API_KEY`

4. **Deploy**:
   - Click "Deploy"
   - Your app is live! 🎉

### Method 2: File Upload

1. Build locally:
```bash
npm run build
```

2. Upload to Launch:
   - Zip your project
   - Upload to Launch
   - Configure environment variables

## 📦 Deploy to Marketplace

### 1. Update Manifest

Edit `manifest/app.json` with your Launch URL:

```json
{
  "webhooks": [
    {
      "target_url": "https://your-project.launch.contentstack.com/api/webhook",
      "channels": [
        "entry.create",
        "entry.update",
        "entry.delete",
        "entry.publish"
      ]
    }
  ]
}
```

### 2. Upload to Developer Hub

- Upload `manifest/app.json`
- Your app's frontend is already deployed on Launch
- API routes work automatically! ✅

### 3. Install in Stack

1. Install app in your Stack
2. Configure Contentstack credentials:

```bash
curl -X POST https://your-project.launch.contentstack.com/api/install \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "your_stack_api_key",
    "delivery_token": "your_delivery_token",
    "environment": "production"
  }'
```

3. Trigger initial sync:

```bash
curl -X POST https://your-project.launch.contentstack.com/api/sync
```

## 🧪 Testing

### Add Test Content

```bash
# Add a test document
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Document",
    "content": "This is test content for the chatbot.",
    "id": "test-123"
  }'

# Check knowledge base
curl http://localhost:3000/api/knowledge

# Test chat
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Tell me about test document"}'
```

## 📂 Project Structure

```
chatbot-marketplace-nextjs/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Dashboard (home page)
│   ├── globals.css             # Global styles
│   ├── dashboard.css           # Dashboard styles
│   ├── chat-ui/
│   │   ├── page.tsx            # Chat UI page
│   │   └── chat.css            # Chat styles
│   └── api/                    # API Routes (Next.js)
│       ├── chat/route.ts       # POST /api/chat
│       ├── webhook/route.ts    # POST /api/webhook
│       ├── install/route.ts    # POST /api/install
│       ├── sync/route.ts       # POST /api/sync
│       ├── knowledge/route.ts  # GET/DELETE /api/knowledge
│       ├── config/route.ts     # GET /api/config
│       └── health/route.ts     # GET /api/health
├── lib/
│   ├── vectorStore.ts          # Vector search engine
│   └── contentstackSync.ts    # Contentstack integration
├── public/
│   └── chatbot-widget.js       # Embeddable widget
├── manifest/
│   └── app.json                # Marketplace manifest
├── next.config.js              # Next.js configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies

```

## 🎨 Customization

### Change Colors

Edit `app/chat-ui/chat.css` and `app/dashboard.css` to customize the gradient colors:

```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

### Modify Widget

Edit `public/chatbot-widget.js` to customize the floating widget appearance.

## 🔧 Configuration

### Environment Variables

**Required:**
- `GEMINI_API_KEY` - Your Google Gemini API key

**Optional:**
- `NEXT_PUBLIC_APP_URL` - Your app URL (for widget)

### Launch Configuration

In Launch project settings:
- **Framework**: Next.js (auto-detected)
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Node Version**: 18.x or higher

## 📊 How It Works

```
┌─────────────────────────────────────────────┐
│          CONTENTSTACK STACK                  │
│  (Blog Posts, Products, FAQs, etc.)         │
└──────────────┬──────────────────────────────┘
               │
               │ Webhooks (auto-configured)
               ▼
┌─────────────────────────────────────────────┐
│      NEXT.JS APP ON LAUNCH                   │
│                                              │
│  ┌────────────────────────────────┐         │
│  │  Frontend (Pages)              │         │
│  │  • Dashboard (/)               │         │
│  │  • Chat UI (/chat-ui)          │         │
│  └────────────────────────────────┘         │
│                                              │
│  ┌────────────────────────────────┐         │
│  │  API Routes (Serverless)       │         │
│  │  • /api/chat                   │         │
│  │  • /api/webhook                │         │
│  │  • /api/sync                   │         │
│  └────────────────────────────────┘         │
│                                              │
│  ┌────────────────────────────────┐         │
│  │  Vector Store                  │         │
│  │  (In-memory embeddings)        │         │
│  └────────────────────────────────┘         │
└──────────────┬──────────────────────────────┘
               │
               ▼
      ┌────────────────────┐
      │  Google Gemini API │
      │  • Embeddings      │
      │  • Chat Generation │
      └────────────────────┘
```

## 🚀 Advantages of Next.js

### vs Previous Vite + Express Setup:

| Feature | Vite + Express | Next.js |
|---------|---------------|---------|
| Deployment | 2 separate (frontend + API) | 1 unified ✅ |
| API Routes | Express separately | Built-in ✅ |
| Launch Support | Manual setup | Auto-detected ✅ |
| Build Steps | Multiple | Single `npm run build` ✅ |
| Serverless Functions | Separate uploads | Automatic ✅ |
| Configuration | Complex | Simple ✅ |
| Maintenance | More moving parts | Single codebase ✅ |

## 🐛 Troubleshooting

### Build Errors

If you get TypeScript errors:
```bash
npm run build -- --no-lint
```

### API Routes Not Working

Check `.env.local` exists with:
```bash
GEMINI_API_KEY=your_key_here
```

### Widget Not Loading

Update `public/chatbot-widget.js` line 156 with your Launch URL.

## 📝 Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run linter
```

## 🎯 Next Steps

- [ ] Deploy to Launch
- [ ] Configure webhooks in Contentstack
- [ ] Test with real content
- [ ] Embed widget on your website
- [ ] Monitor API usage
- [ ] Consider adding persistent storage (database)

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Contentstack Launch Docs](https://www.contentstack.com/docs/developers/launch)
- [Next.js on Launch Guide](https://www.contentstack.com/docs/developers/launch)

## 🤝 Support

Need help? Check out:
- Contentstack Developer Hub
- Next.js Discord
- Google Gemini API Docs

---

**Built with ❤️ using Next.js 14, Google Gemini AI, and Contentstack**

