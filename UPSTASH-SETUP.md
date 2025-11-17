# 🚀 Upstash Vector Setup Guide

## What Changed?

Your chatbot now uses **Upstash Vector** - a cloud-based vector database that persists your data across server restarts and API calls!

---

## ✅ Step 1: Install Upstash SDK

```bash
cd /Users/aryan.bansal/Downloads/chatbot-marketplace-repo
npm install @upstash/vector
```

---

## ✅ Step 2: Create Upstash Vector Index

1. **Sign up**: Go to https://console.upstash.com/
2. **Create account** (free, no credit card required)
3. **Create Vector Index**:
   - Click "Create Index"
   - **Name**: `chatbot-vectors` (or any name you like)
   - **Region**: Choose closest to you (e.g., `us-east-1`)
   - **Dimensions**: `768` (for Gemini text-embedding-004)
   - **Similarity**: `COSINE`
   - Click "Create"

---

## ✅ Step 3: Get Your Credentials

After creating the index:

1. Click on your index name
2. Go to the **"REST API"** tab
3. Copy these two values:
   - **UPSTASH_VECTOR_REST_URL** (e.g., `https://xxx-xxx.upstash.io`)
   - **UPSTASH_VECTOR_REST_TOKEN** (long token string)

---

## ✅ Step 4: Add to Environment Variables

Add these to your `.env` file:

```bash
# Upstash Vector Configuration
UPSTASH_VECTOR_REST_URL=https://your-index-url.upstash.io
UPSTASH_VECTOR_REST_TOKEN=your_upstash_token_here
```

### Complete `.env` example:

```bash
# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Next.js App URL
NEXT_PUBLIC_APP_URL=https://chatbot-marketplace-try.contentstackapps.com

# Contentstack Configuration
CONTENTSTACK_STACK_API_KEY=your_stack_api_key_here
CONTENTSTACK_DELIVERY_TOKEN=your_delivery_token_here
CONTENTSTACK_ENVIRONMENT=production
CONTENTSTACK_REGION=US

# Upstash Vector (NEW!)
UPSTASH_VECTOR_REST_URL=https://your-index-url.upstash.io
UPSTASH_VECTOR_REST_TOKEN=your_upstash_token_here
```

---

## ✅ Step 5: Restart Dev Server

```bash
# Stop current server (Ctrl+C)
npm run dev
```

---

## ✅ Step 6: Sync Your Content

1. Open dashboard: http://localhost:3000
2. Click **"Sync Content"**
3. Watch the magic happen! ✨

You should see:
```
✅ Upstash Vector initialized
✅ Upstash: Added/Updated document: blt123...
✅ Upstash: Added/Updated document: blt456...
```

---

## ✅ Step 7: Test Your Chatbot

1. Go to chat UI: http://localhost:3000/chat-ui
2. Ask: "Tell me about CloudNine Solutions"
3. It should now work! 🎉

---

## 🎯 Benefits You Just Got

### Before (File-based):
- ❌ Data lost on server restart
- ❌ Doesn't work across API routes
- ❌ Not scalable
- ❌ Can't deploy to serverless

### After (Upstash Vector):
- ✅ Data persists forever
- ✅ Works across all API routes
- ✅ Scales automatically
- ✅ Perfect for serverless (Vercel, Launch)
- ✅ 10K vectors free tier
- ✅ Fast vector similarity search
- ✅ Built-in backup & recovery

---

## 📊 Monitoring

### Check Your Index

Visit https://console.upstash.com/ to see:
- Number of vectors stored
- Query statistics
- Storage usage
- API request logs

### Check in Dashboard

Your chatbot dashboard will now show:
- Document count from Upstash
- Configured status

---

## 🔧 Troubleshooting

### "Upstash Vector not configured"

**Problem**: Environment variables not set or server not restarted

**Solution**:
1. Check `.env` has both `UPSTASH_VECTOR_REST_URL` and `UPSTASH_VECTOR_REST_TOKEN`
2. Restart dev server: `Ctrl+C` then `npm run dev`

### "Failed to generate embedding"

**Problem**: Gemini API key issue

**Solution**: Check `GEMINI_API_KEY` is correct

### "Upstash upsert error"

**Problem**: Wrong dimensions or index configuration

**Solution**: 
1. Make sure your Upstash index has **768 dimensions**
2. Similarity function should be **COSINE**
3. Delete and recreate index if needed

### No results when searching

**Problem**: Content not synced yet

**Solution**: Click "Sync Content" button in dashboard

---

## 🚀 Deploy to Production

### For Contentstack Launch:

1. Go to your Launch project settings
2. Add environment variables:
   ```
   UPSTASH_VECTOR_REST_URL=https://...
   UPSTASH_VECTOR_REST_TOKEN=...
   ```
3. Redeploy
4. Sync content from dashboard

### For Vercel:

1. Project Settings → Environment Variables
2. Add both Upstash variables
3. Redeploy
4. Sync content

---

## 📈 Free Tier Limits

Upstash Vector free tier includes:
- ✅ **10,000 vectors** (you have 61 - plenty of room!)
- ✅ **10,000 queries per day**
- ✅ **10 GB storage**
- ✅ **1 index**

You're well within limits! 🎉

---

## 🎓 What You Learned

1. ✅ Installed Upstash Vector SDK
2. ✅ Created a vector index in the cloud
3. ✅ Configured environment variables
4. ✅ Migrated from file-based to cloud storage
5. ✅ Your chatbot now has persistent memory!

---

## 🆘 Need Help?

- **Upstash Docs**: https://upstash.com/docs/vector/overall/getstarted
- **Upstash Support**: support@upstash.com
- **Dashboard**: https://console.upstash.com/

---

## 🎉 You're All Set!

Your chatbot now uses professional-grade cloud vector storage! 

**Next steps:**
1. Sync your content
2. Test the chatbot
3. Deploy to production
4. Share with your team! 🚀

