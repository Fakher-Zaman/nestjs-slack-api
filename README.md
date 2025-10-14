# 🤖 Slack Bot with RAG Integration

A production-ready Slack bot built with NestJS that listens to messages, extracts user context, calls a RAG API, and logs all conversations to PostgreSQL.

## ✨ Features

- ✅ **Event Listening** - Handles messages, mentions, and DMs
- ✅ **User Context Extraction** - Captures user name, email, and IDs
- ✅ **Tenant Management** - Multi-workspace support with OAuth
- ✅ **RAG API Integration** - Calls your RAG API with full context (mock for now)
- ✅ **Response Formatting** - Sends formatted responses with threading support
- ✅ **Analytics Logging** - Logs all conversations to PostgreSQL

## 🏗️ Architecture

```
Slack API ←→ ngrok ←→ Your Bot (Port 3000) ←→ PostgreSQL
                              ↓
                         RAG API (Port 4000)
```

**Single Service on Port 3000:**
- `/slack/install` - OAuth installation
- `/slack/oauth/callback` - OAuth callback
- `/slack/events` - Event webhook (messages, mentions)

## 📋 Prerequisites

- Node.js (v18+)
- PostgreSQL (running on localhost:5432)
- ngrok (for local testing)
- Slack workspace with app creation permissions

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Database

Ensure PostgreSQL is running with these credentials (or update `.env.local`):
- Host: `localhost`
- Port: `5432`
- Username: `postgres`
- Password: `P@ssw0rd`
- Database: `postgres`

### 3. Start ngrok

```bash
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)

### 4. Update Environment Variables

Edit `.env.local`:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=P@ssw0rd
DB_DATABASE=postgres
DB_SYNC=true

# Slack App Credentials (get from api.slack.com/apps)
SLACK_CLIENT_ID=your-client-id
SLACK_CLIENT_SECRET=your-client-secret
SLACK_SIGNING_SECRET=your-signing-secret

# ngrok URL (update with your ngrok URL)
SLACK_REDIRECT_URI=https://abc123.ngrok-free.app/slack/oauth/callback
APP_URL=https://abc123.ngrok-free.app

# App Port
PORT=3000

# RAG API (optional - leave empty for mock responses)
RAG_API_URL=
```

### 5. Configure Slack App

Go to [api.slack.com/apps](https://api.slack.com/apps) and configure:

#### A. OAuth & Permissions → Redirect URLs
Add:
```
https://abc123.ngrok-free.app/slack/oauth/callback
```

#### B. OAuth & Permissions → Bot Token Scopes
Add these 8 scopes:
- `app_mentions:read`
- `channels:history`
- `chat:write`
- `groups:history`
- `im:history`
- `mpim:history`
- `users:read`
- `users:read.email`

#### C. Event Subscriptions
1. Enable Events: **ON**
2. Request URL:
   ```
   https://abc123.ngrok-free.app/slack/events
   ```
3. Wait for **✓ Verified** checkmark

#### D. Subscribe to Bot Events
Add these 5 events:
- `app_mention`
- `message.channels`
- `message.groups`
- `message.im`
- `message.mpim`

Click **Save Changes**

### 6. Start the Application

```bash
npm run start:dev
```

You should see:
```
🚀 Slack Bot Application running on port 3000
📡 Event endpoint: http://localhost:3000/slack/events
🔗 Install URL: http://localhost:3000/slack/install
🔗 Callback URL: http://localhost:3000/slack/oauth/callback
```

### 7. Install App to Slack

1. Visit: `http://localhost:3000/slack/install`
2. Select your workspace
3. Click **Allow**
4. You'll see installation success JSON

### 8. Test the Bot

#### Test Direct Message:
1. Open Slack
2. Go to **Apps** section
3. Find your bot
4. Send: `Hello bot!`
5. Bot responds with mock RAG message

#### Test Channel Message:
1. Go to any channel
2. Invite bot: `/invite @YourBotName`
3. Send a message
4. Bot responds

#### Test Mention:
1. In any channel (where bot is member)
2. Send: `@YourBotName help me`
3. Bot responds in thread

## 📊 Database Schema

### Table: `slack_installations`
Stores workspace OAuth tokens:
```sql
CREATE TABLE slack_installations (
    id UUID PRIMARY KEY,
    team_id VARCHAR UNIQUE NOT NULL,
    team_name VARCHAR NOT NULL,
    access_token VARCHAR NOT NULL,
    bot_user_id VARCHAR,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Table: `conversation_logs`
Stores all bot interactions:
```sql
CREATE TABLE conversation_logs (
    id UUID PRIMARY KEY,
    team_id VARCHAR NOT NULL,
    channel_id VARCHAR NOT NULL,
    user_id VARCHAR NOT NULL,
    user_name VARCHAR,
    user_email VARCHAR,
    user_message TEXT NOT NULL,
    bot_response TEXT NOT NULL,
    thread_ts VARCHAR,
    message_ts VARCHAR,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## 🔍 Verify Installation

### Check Database:
```bash
psql -h localhost -U postgres -d postgres
```

```sql
-- Check installations
SELECT team_name, is_active FROM slack_installations;

-- Check conversations
SELECT user_name, user_message, bot_response, created_at 
FROM conversation_logs 
ORDER BY created_at DESC 
LIMIT 5;
```

### Check Logs:
Terminal should show:
```
📨 Slack Event: {...}
💬 Message from user U123: Hello bot!
🤖 Calling RAG API: (mock)
✅ Response sent and logged
📊 Conversation logged: uuid-here
```

## 🔮 RAG API Integration

Currently, the bot returns mock responses. To integrate your real RAG API:

### 1. Update `.env.local`:
```env
RAG_API_URL=http://localhost:4000/api/rag
```

### 2. Your RAG API should accept:
```json
POST /api/rag
{
  "teamId": "T123456",
  "userId": "U123456",
  "userName": "John Doe",
  "userEmail": "john@example.com",
  "channelId": "C123456",
  "message": "User's question"
}
```

### 3. Your RAG API should return:
```json
{
  "message": "Intelligent response from RAG"
}
```

No code changes needed - the bot automatically uses your RAG API when configured!

## 📈 Analytics Queries

### View all conversations:
```sql
SELECT 
  user_name,
  user_message,
  bot_response,
  created_at
FROM conversation_logs
ORDER BY created_at DESC;
```

### Messages per user:
```sql
SELECT 
  user_name,
  COUNT(*) as message_count
FROM conversation_logs
GROUP BY user_name
ORDER BY message_count DESC;
```

### Daily activity:
```sql
SELECT 
  DATE(created_at) as date,
  COUNT(*) as messages
FROM conversation_logs
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

## 🐛 Troubleshooting

### Bot Not Responding

**Check:**
- [ ] Application running on port 3000?
- [ ] ngrok running and forwarding to port 3000?
- [ ] Bot invited to channel? (`/invite @BotName`)
- [ ] Event Subscriptions URL verified in Slack app?

**Test manually:**
```bash
curl -X POST http://localhost:3000/slack/events \
  -H "Content-Type: application/json" \
  -d '{"type":"url_verification","challenge":"test123"}'
```
Should return: `test123`

### URL Verification Failed

**Solution:**
1. Start application first: `npm run start:dev`
2. Wait for: "Slack Bot Application running on port 3000"
3. Then enter URL in Slack Event Subscriptions
4. Ensure ngrok is forwarding to port 3000

### User Info is Null

**Solution:**
1. Check bot has `users:read` and `users:read.email` scopes
2. Reinstall app: Visit `http://localhost:3000/slack/install`

### ngrok URL Changed

**Solution:**
ngrok free tier gives new URL on each restart.

1. Get new URL: `ngrok http 3000`
2. Update `.env.local` with new URL
3. Update Slack app:
   - OAuth Redirect URLs
   - Event Subscriptions Request URL
4. Restart application

**Permanent Fix:** Use ngrok paid plan ($8/month) for static URL

## 📁 Project Structure

```
src/
├── main.ts                          # Application entry point (Port 3000)
├── app.module.ts                    # Main module
├── slack/
│   ├── slack.controller.ts          # OAuth & Events endpoints
│   ├── slack.service.ts             # Bot logic & event handling
│   ├── slack.module.ts              # Slack module
│   ├── slack.entity.ts              # Installations table
│   ├── services/
│   │   └── rag.service.ts           # RAG API integration
│   └── entities/
│       └── conversation-log.entity.ts  # Logs table
└── users/                           # User management (optional)
```

## 🔒 Security

- ✅ Slack signature verification (HMAC-SHA256)
- ✅ OAuth token secure storage
- ✅ Environment variable configuration
- ✅ Request validation

## 🚀 Deployment

### For Production:

1. **Deploy to cloud** (Heroku, AWS, Railway, etc.)
2. **Get static domain** (no more ngrok)
3. **Update Slack app URLs** with production domain
4. **Set environment variables** on hosting platform
5. **Use production database** (not localhost)

### Example (Heroku):
```bash
heroku create your-slack-bot
heroku addons:create heroku-postgresql:mini
git push heroku main
```

Update Slack app URLs to: `https://your-slack-bot.herokuapp.com`

## 📝 Available Scripts

```bash
# Development
npm run start:dev          # Start with hot reload

# Production
npm run build              # Build for production
npm run start:prod         # Run production build

# Testing
npm run test               # Run tests
npm run test:watch         # Run tests in watch mode

# Code Quality
npm run lint               # Lint code
npm run format             # Format code
```

## 🎯 What Happens When User Sends Message

```
1. User sends "Hello" in Slack
   ↓
2. Slack sends event to POST /slack/events
   ↓
3. Bot verifies Slack signature
   ↓
4. Extracts: team_id, user_id, channel_id, message
   ↓
5. Looks up workspace token from database
   ↓
6. Fetches user info (name, email) from Slack API
   ↓
7. Calls RAG API with full context
   ↓
8. RAG API returns response (or mock response)
   ↓
9. Bot sends response to Slack (threaded)
   ↓
10. Logs conversation to database
   ↓
11. User sees response in Slack
```

## 🎉 Success Indicators

When everything works:

**Terminal:**
```
📨 Slack Event: {"type":"event_callback",...}
💬 Message from user U123: Hello bot!
🤖 Calling RAG API: (mock)
✅ Response sent and logged
📊 Conversation logged: 550e8400-e29b-41d4-a716-446655440000
```

**Slack:**
```
You: Hello bot!
Bot: Hi John Doe! I received your message: "Hello bot!". 
     This is a mock RAG response. I'm here to help!
```

**Database:**
```sql
SELECT * FROM conversation_logs ORDER BY created_at DESC LIMIT 1;
-- Shows your conversation with full user context
```

## 🔄 Daily Development Workflow

1. Start PostgreSQL
2. Start ngrok: `ngrok http 3000`
3. If ngrok URL changed, update `.env.local` and Slack app
4. Start app: `npm run start:dev`
5. Test with Slack messages

## 📞 Support

### Check Logs
Most issues show up in terminal logs. Look for:
- Error messages
- Stack traces
- Slack event data

### Debug with ngrok
Visit http://localhost:4040 to see:
- All HTTP requests
- Request/response details
- Timing information

### Test Endpoints
```bash
# Test event endpoint
curl http://localhost:3000/slack/events

# Test install endpoint
curl http://localhost:3000/slack/install
```

## 📚 Key Files

- **`.env.local`** - Configuration (Slack credentials, database, ngrok URL)
- **`src/main.ts`** - Application entry point
- **`src/slack/slack.service.ts`** - Main bot logic
- **`src/slack/services/rag.service.ts`** - RAG API integration
- **`package.json`** - Dependencies and scripts

## ✅ Checklist

Before testing:
- [ ] PostgreSQL running
- [ ] ngrok running on port 3000
- [ ] `.env.local` configured with Slack credentials
- [ ] `.env.local` configured with ngrok URL
- [ ] Slack app configured (scopes, events, URLs)
- [ ] Application running: `npm run start:dev`
- [ ] App installed to workspace
- [ ] Bot invited to test channel

## 🎊 You're Ready!

Your Slack bot is now:
- ✅ Listening for messages and mentions
- ✅ Extracting full user context
- ✅ Calling RAG API (mock for now)
- ✅ Responding intelligently
- ✅ Logging everything to PostgreSQL

**Next Steps:**
1. Test with different message types
2. Monitor database for analytics
3. Build your RAG API
4. Update `RAG_API_URL` when ready
5. Deploy to production

---

**Built with:** NestJS, TypeScript, PostgreSQL, TypeORM

**License:** UNLICENSED
