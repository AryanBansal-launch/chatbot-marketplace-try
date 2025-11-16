# Deployment Checklist for Contentstack Marketplace

## ✅ Pre-Deployment Checklist

### 1. **Environment Variables**

Create a `.env` file with:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3000
```

For production, ensure `GEMINI_API_KEY` is set in your hosting environment.

### 2. **Build the Frontend**

```bash
npm install
npm run build
```

This generates the `app/` folder with the compiled frontend.

### 3. **Test Locally**

```bash
npm run start
```

- Visit `http://localhost:3000` - Dashboard should load
- Visit `http://localhost:3000/chat-ui` - Chat interface should work
- Test webhook: `./test-webhook.sh` (requires `chmod +x test-webhook.sh`)
- Test chat with context-aware responses

### 4. **Files to Upload**

#### To App Hosting:
```
app/
├── index.html
├── assets/
│   ├── dashboard-*.js
│   └── dashboard-*.css
└── chatbot-widget.js
```

#### To Launch (Serverless Functions):
```
api/
├── chat.js                  ✅ Updated with vector store
├── webhook.js              ✅ Content indexing
├── vectorStore.js          ✅ Vector search engine
├── contentstack-sync.js    ✅ Stack integration
└── health.js               ✅ Health check
```

#### Manifest:
```
manifest/app.json           ✅ Updated with webhooks & config
```

## 🔧 Configuration

### Manifest Configuration (`manifest/app.json`)

The manifest now includes:

1. **Webhooks** - Auto-configured to receive content updates:
   - `entry.create`
   - `entry.update`
   - `entry.delete`
   - `entry.publish`
   - `entry.unpublish`

2. **Config Fields** - Users will be prompted for:
   - `gemini_api_key` - Required for AI functionality

3. **Installation Redirect** - After installation, users are redirected to the dashboard

### Required Environment Variables

In your hosting environment (Launch, etc.):

```bash
# Required
GEMINI_API_KEY=your_key_here

# Optional (auto-populated)
CS_API_KEY=
CS_DELIVERY_TOKEN=
CS_ENVIRONMENT=production
CS_REGION=US
```

## 📡 API Endpoints

Your app exposes these endpoints:

### Public Endpoints
- `POST /api/chat` - Chat with AI (context-aware)
- `POST /api/webhook` - Receive content updates from Contentstack

### Configuration Endpoints
- `POST /api/install` - Initialize Stack credentials
- `POST /api/sync` - Trigger full content sync
- `GET /api/config` - Check configuration status

### Management Endpoints
- `GET /api/knowledge` - View indexed documents
- `DELETE /api/knowledge/:id` - Remove document

## 🚀 Deployment Steps

### Step 1: Upload to Developer Hub

1. Go to Contentstack Developer Hub
2. Create new app or update existing
3. Upload `manifest/app.json`
4. Upload contents of `app/` folder to App Hosting

### Step 2: Deploy Serverless Functions

1. Go to Contentstack Launch
2. Create new site or select existing
3. Upload `api/*` files as serverless functions
4. Set environment variable: `GEMINI_API_KEY`

### Step 3: Configure App in Stack

1. Install app in your Stack
2. Provide Gemini API Key when prompted
3. The app will automatically:
   - Configure webhooks
   - Set up content sync
   - Generate embeddings for existing content

### Step 4: Initial Content Sync

After installation, trigger initial sync:

**Option A: Automatic (via Dashboard)**
- Visit the dashboard UI
- Click "Sync Content" button (if implemented)

**Option B: Manual (via API)**
```bash
curl -X POST https://your-app-url.com/api/install \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "your_stack_api_key",
    "delivery_token": "your_delivery_token",
    "environment": "production"
  }'

curl -X POST https://your-app-url.com/api/sync
```

### Step 5: Test the Integration

1. **Test Chat**: Visit `/chat-ui` and ask questions
2. **Test Webhooks**: Publish content in Stack, verify it gets indexed
3. **Check Knowledge Base**: `GET /api/knowledge`
4. **Test Widget**: Add widget code to a test site

## 🐛 Troubleshooting

### Chat Not Working
- Check `GEMINI_API_KEY` is set
- Verify API quota hasn't been exceeded
- Check browser console for errors

### No Context in Responses
- Run `GET /api/config` to check if documents are indexed
- Trigger manual sync: `POST /api/sync`
- Check webhook is configured in Stack settings

### Webhooks Not Firing
- Verify webhook URL in Stack → Settings → Webhooks
- Check webhook endpoint is publicly accessible
- Review Launch logs for errors

## 📊 Monitoring

Monitor your app:

1. **Check Stats**:
   ```bash
   curl https://your-app-url.com/api/config
   ```

2. **View Indexed Content**:
   ```bash
   curl https://your-app-url.com/api/knowledge
   ```

3. **Health Check**:
   ```bash
   curl https://your-app-url.com/api/health
   ```

## 🔒 Security

- Never commit `.env` file
- Store API keys securely in environment variables
- Use HTTPS for all endpoints
- Validate webhook payloads in production
- Implement rate limiting for public endpoints

## 📝 Post-Deployment

After successful deployment:

1. Test widget on a live website
2. Monitor API usage and quotas
3. Collect user feedback
4. Update README with production URLs
5. Consider adding:
   - Authentication for admin endpoints
   - Persistent vector store (database)
   - Analytics tracking
   - Error reporting (Sentry, etc.)

## 🎯 Next Steps

Consider these enhancements:

- [ ] Add authentication for management endpoints
- [ ] Implement persistent storage (PostgreSQL + pgvector)
- [ ] Add admin UI for knowledge base management
- [ ] Implement conversation history
- [ ] Add multilingual support
- [ ] Add analytics dashboard
- [ ] Implement rate limiting
- [ ] Add custom branding options

---

**Ready to Deploy?** ✅ All files are configured and ready!

