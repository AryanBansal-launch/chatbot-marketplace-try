# 🚀 Quick Start - Next.js Chatbot

Get your Next.js chatbot running in **5 minutes**!

## Step 1: Install (30 seconds)

```bash
npm install
```

## Step 2: Configure (1 minute)

Create `.env.local`:

```bash
GEMINI_API_KEY=your_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Get your free Gemini API key: https://aistudio.google.com/app/apikey

## Step 3: Run (10 seconds)

```bash
npm run dev
```

## Step 4: Test (2 minutes)

Open in browser:
- **Dashboard**: http://localhost:3000
- **Chat UI**: http://localhost:3000/chat-ui

Add test content:
```bash
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "About Us",
    "content": "We are a tech company building AI solutions.",
    "id": "about-1"
  }'
```

Test chat:
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Tell me about your company"}'
```

## Step 5: Deploy to Launch (1 minute)

```bash
# Option A: Push to GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main

# Then in Launch:
# 1. Create Project from GitHub
# 2. Add GEMINI_API_KEY to env vars
# 3. Deploy!
```

```bash
# Option B: File upload
npm run build
# Upload to Launch
```

## ✅ That's It!

Your chatbot is now running!

### Next Steps:

1. **Connect to Contentstack**:
```bash
curl -X POST https://your-launch-url.com/api/install \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "your_stack_api_key",
    "delivery_token": "your_delivery_token"
  }'

curl -X POST https://your-launch-url.com/api/sync
```

2. **Embed Widget**:
```html
<script src="https://your-launch-url.com/chatbot-widget.js?site_key=demo" async></script>
```

3. **Configure Webhooks**:
   - Go to Stack → Settings → Webhooks
   - Add: `https://your-launch-url.com/api/webhook`
   - Select all entry events

## 📚 Full Documentation

- Complete Guide: `README-NEXTJS.md`
- Migration Info: `MIGRATION-TO-NEXTJS.md`
- Conversion Summary: `CONVERSION-COMPLETE.md`

## 🆘 Troubleshooting

**API not working?**
- Check `.env.local` exists
- Restart server: `npm run dev`

**Build errors?**
```bash
rm -rf node_modules .next
npm install
npm run build
```

**Need help?**
- Check `README-NEXTJS.md`
- Visit https://nextjs.org/docs
- Check https://www.contentstack.com/docs/developers/launch

**Ready to ship!** 🎉

