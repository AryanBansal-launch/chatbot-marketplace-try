# 📝 Manifest Update Guide

## Why Can't I Edit the Manifest in Marketplace?

Once published to Contentstack marketplace, the `app.json` manifest is **read-only**. This ensures:
- **Security**: Prevents unauthorized changes to OAuth configs
- **Consistency**: All installations use the same manifest
- **Integrity**: App behavior remains predictable

## How to Update Your Manifest

### Step 1: Edit Locally

Edit `/manifest/app.json` in this repository. Common changes:

#### Update App Metadata
```json
{
  "name": "Your New App Name",
  "description": "Updated description",
  "icon": "🚀",
  "version": 3  // ⚠️ MUST INCREMENT VERSION
}
```

#### Add/Modify Configuration Fields
```json
{
  "config": {
    "your_new_setting": {
      "type": "text",
      "label": "Your New Setting",
      "placeholder": "Enter value",
      "required": false,
      "default": ""
    }
  }
}
```

#### Update Webhook Channels
```json
{
  "webhooks": [{
    "channels": [
      "entry.create",
      "entry.update",
      "entry.delete",
      "entry.publish",
      "entry.unpublish",
      "asset.create",      // Add more events
      "asset.update"
    ]
  }]
}
```

### Step 2: Increment Version

**CRITICAL**: You MUST update the version number:

```json
{
  "version": 3  // Increment from 2 → 3
}
```

### Step 3: Test Locally

Before republishing, test your changes:

```bash
# Test the manifest is valid JSON
cat manifest/app.json | jq .

# Test local installation
curl -X POST http://localhost:3000/api/install \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "gemini_api_key": "your_key",
      "contentstack_stack_api_key": "your_stack_key",
      "contentstack_delivery_token": "your_token",
      "contentstack_environment": "production",
      "contentstack_region": "US"
    }
  }'
```

### Step 4: Rebuild & Redeploy

```bash
# Build the app
npm run build

# Deploy to Contentstack Launch
# (via GitHub integration or file upload)
```

### Step 5: Update in Developer Hub

1. Go to **Developer Hub** → **Your App**
2. Click **"Update App"** or **"New Version"**
3. Upload the new `manifest/app.json`
4. Submit for review (if required)
5. Publish the new version

### Step 6: Update Installations

After publishing the new version:

- **Existing installations**: May need to "Update" in the marketplace
- **New installations**: Will get the latest version automatically
- **Configuration**: Users will see new config fields

## Common Manifest Changes

### Add Environment Variable

```json
{
  "config": {
    "custom_api_endpoint": {
      "type": "text",
      "label": "Custom API Endpoint",
      "placeholder": "https://api.example.com",
      "instruction": "Optional: Override default API endpoint",
      "required": false,
      "default": ""
    }
  }
}
```

### Change OAuth Scopes

```json
{
  "oauth": {
    "user_token_config": {
      "enabled": true,
      "scopes": ["content:read", "content:write"],
      "allow_pkce": true
    }
  }
}
```

### Add New UI Location

```json
{
  "ui_locations": [
    {
      "type": "stack_dashboard",
      "meta": {
        "path": "/",
        "name": "Chatbot Dashboard",
        "icon": "💬"
      }
    },
    {
      "type": "cs_entry_sidebar",
      "meta": {
        "name": "Ask Chatbot",
        "icon": "🤖"
      }
    }
  ]
}
```

## Version History Best Practices

Keep track of your changes:

```json
{
  "version": 3,
  "changelog": "v3: Added auto-sync on installation, v2: Initial release"
}
```

## Troubleshooting

### "Version already exists"
- Increment the version number in `app.json`

### "Invalid manifest"
- Validate JSON: `cat manifest/app.json | jq .`
- Check all required fields are present
- Ensure OAuth credentials are valid

### "Config not appearing"
- Clear browser cache
- Reinstall the app
- Check version number was incremented

### "Changes not taking effect"
- Ensure you deployed the new code to Launch
- Update the app in marketplace, don't just republish
- Users may need to reinstall or update

## Quick Reference: Manifest Structure

```json
{
  "uid": "unique-app-id",
  "name": "App Name",
  "description": "Description",
  "version": 1,                    // ⚠️ INCREMENT ON CHANGES
  "target_type": "stack",
  "visibility": "private",
  "icon": "🤖",
  
  "oauth": { /* OAuth config */ },
  
  "hosting": {
    "provider": "launch",
    "deployment_url": "https://your-app.com"
  },
  
  "config": { /* User configuration fields */ },
  
  "ui_locations": [ /* Where app appears */ ],
  
  "webhooks": [ /* Webhook configuration */ ],
  
  "installation": {
    "redirect_url": "https://your-app.com/?installed=true"
  }
}
```

## Need Help?

- **Contentstack Docs**: https://www.contentstack.com/docs/developers/marketplace
- **Launch Docs**: https://www.contentstack.com/docs/developers/launch
- **Developer Hub**: https://app.contentstack.com/#!/developer-hub

