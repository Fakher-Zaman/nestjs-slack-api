# 🚀 Quick Reference Card

## One-Time Setup

```bash
# 1. Install dependencies
npm install

# 2. Start ngrok (keep running)
ngrok http 3000

# 3. Update .env.local with:
#    - Slack credentials (from api.slack.com/apps)
#    - ngrok URL (from step 2)

# 4. Configure Slack app at api.slack.com/apps:
#    - Add 8 bot scopes
#    - Add 5 bot events
#    - Set redirect URL: https://your-ngrok-url/slack/oauth/callback
#    - Set event URL: https://your-ngrok-url/slack/events

# 5. Start app
npm run start:dev

# 6. Install to workspace
# Visit: http://localhost:3000/slack/install
```

## Daily Workflow

```bash
# 1. Start PostgreSQL (if not running)

# 2. Start ngrok
ngrok http 3000

# 3. If ngrok URL changed:
#    - Update .env.local
#    - Update Slack app URLs

# 4. Start app
npm run start:dev

# 5. Test in Slack
```

## Quick Commands

```bash
# Start development
npm run start:dev

# Build for production
npm run build

# Run production
npm run start:prod

# Check database
psql -h localhost -U postgres -d postgres

# Test endpoint
curl http://localhost:3000/slack/events
```

## Slack App Configuration

### Bot Token Scopes (8 required):
- `app_mentions:read`
- `channels:history`
- `chat:write`
- `groups:history`
- `im:history`
- `mpim:history`
- `users:read`
- `users:read.email`

### Bot Events (5 required):
- `app_mention`
- `message.channels`
- `message.groups`
- `message.im`
- `message.mpim`

### URLs to Configure:
- **Redirect URL:** `https://your-ngrok-url/slack/oauth/callback`
- **Event URL:** `https://your-ngrok-url/slack/events`

## Environment Variables (.env.local)

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=P@ssw0rd
DB_DATABASE=postgres
DB_SYNC=true

# Slack (from api.slack.com/apps)
SLACK_CLIENT_ID=your-client-id
SLACK_CLIENT_SECRET=your-client-secret
SLACK_SIGNING_SECRET=your-signing-secret

# ngrok URL
SLACK_REDIRECT_URI=https://your-ngrok-url/slack/oauth/callback
APP_URL=https://your-ngrok-url/slack/oauth-free.app

# Port
PORT=3000

# RAG API (optional)
RAG_API_URL=
```

## Testing Checklist

- [ ] App running on port 3000
- [ ] ngrok forwarding to port 3000
- [ ] Visit: http://localhost:3000/slack/install
- [ ] Authorize app
- [ ] Send DM to bot
- [ ] Bot responds
- [ ] Check database for logs

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Bot not responding | Check app running, ngrok active, bot invited to channel |
| URL verification failed | Start app before entering URL in Slack |
| User info null | Add `users:read` and `users:read.email` scopes, reinstall |
| ngrok URL changed | Update `.env.local` and Slack app URLs |

## Database Queries

```sql
-- Check installations
SELECT * FROM slack_installations;

-- View conversations
SELECT user_name, user_message, bot_response, created_at 
FROM conversation_logs 
ORDER BY created_at DESC 
LIMIT 10;

-- Messages per user
SELECT user_name, COUNT(*) 
FROM conversation_logs 
GROUP BY user_name;
```

## Endpoints

- `http://localhost:3000/slack/install` - Install app
- `http://localhost:3000/slack/oauth/callback` - OAuth callback
- `http://localhost:3000/slack/events` - Event webhook

## ngrok Web Interface

Visit: http://localhost:4040
- See all requests
- Debug Slack events
- Replay requests

## Success Indicators

**Terminal shows:**
```
📨 Slack Event: {...}
💬 Message from user U123: Hello!
🤖 Calling RAG API: (mock)
✅ Response sent and logged
```

**Slack shows:**
```
You: Hello!
Bot: Hi [Your Name]! I received your message...
```

**Database shows:**
```sql
SELECT COUNT(*) FROM conversation_logs;
-- Should increase with each message
```

---

**Full documentation:** See README.md
