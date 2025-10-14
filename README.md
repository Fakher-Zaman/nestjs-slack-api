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

The bot supports 5 different event types and 8 scopes. Here's how to test each:

#### ✅ Test 1: Direct Messages (DM) - `message.im`
Tests the `im:history` scope and `message.im` event.

1. Open Slack
2. Go to **Apps** section in left sidebar
3. Find your bot (by app name)
4. Click to open direct message
5. Send: `Hello bot!`
6. **Expected:** Bot responds with mock RAG message
7. Send: `What can you do?`
8. **Expected:** Bot responds again
9. **Verify:** Check database for logged conversations

**What's being tested:**
- Direct message handling
- User context extraction (name, email)
- RAG API call
- Response in DM
- Database logging

#### ✅ Test 2: Public Channel Messages - `message.channels`
Tests the `channels:history` and `chat:write` scopes with `message.channels` event.

1. Go to any **public channel** (e.g., #general)
2. Invite bot: `/invite @YourBotName`
3. Wait for bot to join
4. Send: `Testing in public channel`
5. **Expected:** Bot responds in the channel
6. Send another message: `Can you help me?`
7. **Expected:** Bot responds again
8. **Verify:** All messages logged to database

**What's being tested:**
- Public channel message handling
- Bot can read channel history
- Bot can write to channels
- Multiple messages in same channel

#### ✅ Test 3: Private Channel Messages - `message.groups`
Tests the `groups:history` scope and `message.groups` event.

1. Create or go to a **private channel** (🔒 icon)
2. Invite bot: `/invite @YourBotName`
3. Send: `Private channel test`
4. **Expected:** Bot responds
5. Send: `This is confidential`
6. **Expected:** Bot responds
7. **Verify:** Private channel messages logged separately

**What's being tested:**
- Private channel access
- Bot can read private channel history
- Bot respects channel privacy
- Separate logging per channel

#### ✅ Test 4: App Mentions - `app_mention`
Tests the `app_mentions:read` scope and `app_mention` event.

1. In any channel where bot is a member
2. Send: `@YourBotName hello there`
3. **Expected:** Bot responds **in a thread**
4. In the thread, send: `@YourBotName continue`
5. **Expected:** Bot responds in same thread
6. In main channel, send: `Hey @YourBotName what's up?`
7. **Expected:** Bot creates new thread and responds
8. **Verify:** All mentions logged with cleaned text (without @mention)

**What's being tested:**
- Mention detection
- Thread handling
- Bot mention removal from text
- Context preservation in threads

#### ✅ Test 5: Group Direct Messages - `message.mpim`
Tests the `mpim:history` scope and `message.mpim` event.

1. Create a group DM with bot and 2+ other users:
   - Click **New Message**
   - Add your bot
   - Add 2 or more colleagues
2. Send: `Hello everyone and @YourBotName`
3. **Expected:** Bot responds to the group
4. Another user sends: `@YourBotName help us`
5. **Expected:** Bot responds
6. **Verify:** Group DM messages logged with all participants

**What's being tested:**
- Group DM handling
- Multiple users in conversation
- Bot can read group DM history
- Context awareness in group settings

#### ✅ Test 6: User Context Extraction - `users:read` & `users:read.email`
Tests the user information scopes.

1. Send a DM to bot: `Who am I?`
2. **Check terminal logs** for:
   ```
   💬 Message from user U123ABC: Who am I?
   ```
3. **Check database:**
   ```sql
   SELECT user_name, user_email FROM conversation_logs 
   ORDER BY created_at DESC LIMIT 1;
   ```
4. **Expected:** Your real name and email are captured
5. Have a colleague send a message
6. **Verify:** Their name and email are also captured

**What's being tested:**
- User info API call
- Name extraction
- Email extraction
- Different users tracked separately

#### ✅ Test 7: Threading and Context
Tests thread handling across all message types.

1. In a channel, send: `Start of thread`
2. Bot responds
3. Click on bot's response to open thread
4. In thread, send: `Continue here`
5. **Expected:** Bot responds in same thread
6. In main channel, send new message: `New topic`
7. **Expected:** Bot creates new thread
8. **Verify:** Database shows correct `thread_ts` for each message

**What's being tested:**
- Thread creation
- Thread continuation
- Separate threads for separate conversations
- Thread timestamp tracking

#### ✅ Test 8: Multiple Channels Simultaneously
Tests bot handling multiple conversations.

1. Open 3 different channels (or DMs)
2. In Channel A, send: `Message A`
3. In Channel B, send: `Message B`
4. In Channel C, send: `Message C`
5. **Expected:** Bot responds to all three
6. Continue conversation in each channel
7. **Verify:** Bot maintains separate context per channel

**What's being tested:**
- Concurrent message handling
- Channel isolation
- No context bleeding between channels
- Proper workspace/channel identification

#### ✅ Test 9: Error Handling
Tests bot resilience.

1. Send a very long message (1000+ characters)
2. **Expected:** Bot still responds
3. Send special characters: `!@#$%^&*()_+{}[]|:;"'<>,.?/`
4. **Expected:** Bot handles gracefully
5. Send emoji: `🚀 🎉 💻 🤖`
6. **Expected:** Bot responds normally
7. Send code block:
   ````
   ```javascript
   console.log('test');
   ```
   ````
8. **Expected:** Bot processes correctly

**What's being tested:**
- Long message handling
- Special character handling
- Emoji support
- Code block handling
- Error recovery

#### ✅ Test 10: Rapid Messages
Tests bot performance.

1. Send 5 messages quickly:
   - `Message 1`
   - `Message 2`
   - `Message 3`
   - `Message 4`
   - `Message 5`
2. **Expected:** Bot responds to all 5 in order
3. **Verify:** All 5 logged to database
4. **Check:** No messages dropped or duplicated

**What's being tested:**
- Message queue handling
- Response order
- No message loss
- Database consistency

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

## 🔍 Test Verification Queries

After running tests, verify everything is working:

### Check All Event Types
```sql
-- View messages by channel type
SELECT 
  channel_id,
  COUNT(*) as message_count,
  MIN(created_at) as first_message,
  MAX(created_at) as last_message
FROM conversation_logs
GROUP BY channel_id
ORDER BY message_count DESC;
```

### Verify User Context Extraction
```sql
-- Check if user names and emails are captured
SELECT 
  user_id,
  user_name,
  user_email,
  COUNT(*) as messages
FROM conversation_logs
WHERE user_name IS NOT NULL
GROUP BY user_id, user_name, user_email;
```

### Check Threading
```sql
-- View threaded conversations
SELECT 
  thread_ts,
  COUNT(*) as messages_in_thread,
  STRING_AGG(user_message, ' → ' ORDER BY created_at) as conversation_flow
FROM conversation_logs
WHERE thread_ts IS NOT NULL
GROUP BY thread_ts
ORDER BY COUNT(*) DESC;
```

### Verify All Channels
```sql
-- List all channels bot has interacted with
SELECT DISTINCT
  channel_id,
  COUNT(*) as total_messages,
  COUNT(DISTINCT user_id) as unique_users
FROM conversation_logs
GROUP BY channel_id;
```

### Check Response Times
```sql
-- View recent conversations with timestamps
SELECT 
  user_name,
  LEFT(user_message, 50) as message,
  LEFT(bot_response, 50) as response,
  created_at
FROM conversation_logs
ORDER BY created_at DESC
LIMIT 20;
```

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

### Messages by channel type:
```sql
-- Analyze which channels are most active
SELECT 
  channel_id,
  COUNT(*) as messages,
  COUNT(DISTINCT user_id) as unique_users,
  MIN(created_at) as first_seen,
  MAX(created_at) as last_seen
FROM conversation_logs
GROUP BY channel_id
ORDER BY messages DESC;
```

### Conversation threads:
```sql
-- View all threaded conversations
SELECT 
  thread_ts,
  channel_id,
  COUNT(*) as thread_length,
  MIN(created_at) as thread_start,
  MAX(created_at) as thread_end
FROM conversation_logs
WHERE thread_ts IS NOT NULL
GROUP BY thread_ts, channel_id
HAVING COUNT(*) > 1
ORDER BY thread_length DESC;
```

## 🚀 Advanced Testing Scenarios

### Scenario 1: Multi-User Conversation
**Purpose:** Test bot in active channel with multiple users

1. Invite 3+ colleagues to a test channel
2. Have each person send a message
3. Bot should respond to each person
4. **Verify:** Each user's context captured separately
5. **Check database:**
   ```sql
   SELECT DISTINCT user_name, user_email 
   FROM conversation_logs 
   WHERE channel_id = 'YOUR_CHANNEL_ID';
   ```

### Scenario 2: Cross-Channel Context
**Purpose:** Verify bot doesn't mix up conversations

1. Start conversation in Channel A: `Remember: Project Alpha`
2. Start conversation in Channel B: `Remember: Project Beta`
3. Continue in Channel A: `What project?`
4. Continue in Channel B: `What project?`
5. **Expected:** Bot maintains separate context per channel
6. **Verify:** No context bleeding between channels

### Scenario 3: Mention in Thread
**Purpose:** Test mentions within existing threads

1. In a channel, start a thread (not with bot)
2. In that thread, mention bot: `@YourBotName join this discussion`
3. **Expected:** Bot responds in the thread
4. Continue thread conversation
5. **Verify:** All responses stay in thread

### Scenario 4: Rapid Mentions
**Purpose:** Test bot under load

1. In a channel, have 3 users simultaneously mention bot
2. User 1: `@YourBotName question 1`
3. User 2: `@YourBotName question 2`
4. User 3: `@YourBotName question 3`
5. **Expected:** Bot responds to all three
6. **Verify:** All logged with correct user context

### Scenario 5: History Access Test
**Purpose:** Verify bot can read channel history

1. Send 5 messages in a channel (before bot joins)
2. Invite bot to channel
3. Bot joins and can see history (via `channels:history` scope)
4. Send: `@YourBotName what was discussed?`
5. **Note:** Bot only processes new messages, but has permission to read history
6. **Verify:** Bot has necessary permissions

### Scenario 6: Private vs Public Channels
**Purpose:** Test bot in different channel types

1. Test in public channel (#general)
2. Test in private channel (🔒 private-test)
3. Test in DM
4. Test in group DM
5. **Verify database:**
   ```sql
   SELECT channel_id, COUNT(*) 
   FROM conversation_logs 
   GROUP BY channel_id;
   ```
6. **Expected:** All channel types logged separately

### Scenario 7: Emoji and Formatting
**Purpose:** Test rich text handling

1. Send: `Hello 👋 @YourBotName`
2. Send: `*bold* _italic_ ~strike~`
3. Send: `:rocket: :tada: :robot:`
4. Send with link: `Check <https://example.com|this>`
5. **Expected:** Bot handles all formatting
6. **Verify:** Messages logged correctly

### Scenario 8: Long Conversation
**Purpose:** Test sustained interaction

1. Have a 20+ message conversation with bot
2. Mix of questions, statements, mentions
3. Include some threaded replies
4. **Expected:** Bot responds to all
5. **Verify:** All 20+ messages in database
6. **Check:** No memory leaks or slowdowns

### Scenario 9: Workspace Switching
**Purpose:** Test multi-workspace support (if you have multiple workspaces)

1. Install bot in Workspace A
2. Install bot in Workspace B
3. Send message in Workspace A
4. Send message in Workspace B
5. **Expected:** Bot responds in both
6. **Verify:** Separate `team_id` in database
7. **Check:** No cross-workspace data leakage

### Scenario 10: Permission Testing
**Purpose:** Verify all scopes are working

1. **Test `chat:write`:** Bot sends messages ✓
2. **Test `channels:history`:** Bot in public channel ✓
3. **Test `groups:history`:** Bot in private channel ✓
4. **Test `im:history`:** Bot in DM ✓
5. **Test `mpim:history`:** Bot in group DM ✓
6. **Test `app_mentions:read`:** Bot responds to @mentions ✓
7. **Test `users:read`:** Bot gets user names ✓
8. **Test `users:read.email`:** Bot gets user emails ✓

**Verify all scopes:**
```sql
-- Check if user emails are captured (users:read.email)
SELECT COUNT(*) as emails_captured 
FROM conversation_logs 
WHERE user_email IS NOT NULL;

-- Check if user names are captured (users:read)
SELECT COUNT(*) as names_captured 
FROM conversation_logs 
WHERE user_name IS NOT NULL;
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

## ✅ Pre-Testing Checklist

Before testing:
- [ ] PostgreSQL running
- [ ] ngrok running on port 3000
- [ ] `.env.local` configured with Slack credentials
- [ ] `.env.local` configured with ngrok URL
- [ ] Slack app configured (scopes, events, URLs)
- [ ] Application running: `npm run start:dev`
- [ ] App installed to workspace
- [ ] Bot invited to test channel

## 🧪 Complete Testing Checklist

### Event Types (5 total)
- [ ] **Test 1:** Direct Messages (`message.im`)
- [ ] **Test 2:** Public Channel Messages (`message.channels`)
- [ ] **Test 3:** Private Channel Messages (`message.groups`)
- [ ] **Test 4:** App Mentions (`app_mention`)
- [ ] **Test 5:** Group Direct Messages (`message.mpim`)

### Bot Scopes (8 total)
- [ ] `app_mentions:read` - Tested in Test 4
- [ ] `channels:history` - Tested in Test 2
- [ ] `chat:write` - Tested in all tests
- [ ] `groups:history` - Tested in Test 3
- [ ] `im:history` - Tested in Test 1
- [ ] `mpim:history` - Tested in Test 5
- [ ] `users:read` - Tested in Test 6
- [ ] `users:read.email` - Tested in Test 6

### Additional Testing
- [ ] **Test 6:** User Context Extraction
- [ ] **Test 7:** Threading and Context
- [ ] **Test 8:** Multiple Channels Simultaneously
- [ ] **Test 9:** Error Handling
- [ ] **Test 10:** Rapid Messages

### Verification Steps
After each test:
- [ ] Check terminal logs for event processing
- [ ] Verify bot response in Slack
- [ ] Check database for logged conversation
- [ ] Confirm user context captured (name, email)
- [ ] Verify no errors in terminal

## 📊 Testing Summary

### Quick Test (5 minutes)
Minimum tests to verify bot is working:
1. ✅ Send DM to bot
2. ✅ Send message in channel
3. ✅ Mention bot with @
4. ✅ Check database for logs
5. ✅ Verify user context captured

### Standard Test (15 minutes)
Recommended tests for full verification:
1. ✅ All 5 event types (Tests 1-5)
2. ✅ User context extraction (Test 6)
3. ✅ Threading (Test 7)
4. ✅ Check database queries
5. ✅ Verify all scopes working

### Comprehensive Test (30 minutes)
Complete testing including edge cases:
1. ✅ All 10 basic tests
2. ✅ All 10 advanced scenarios
3. ✅ All verification queries
4. ✅ Performance testing
5. ✅ Error handling
6. ✅ Multi-user testing

### Expected Results

After complete testing, you should have:

**In Slack:**
- ✅ Bot responds in DMs
- ✅ Bot responds in public channels
- ✅ Bot responds in private channels
- ✅ Bot responds to @mentions
- ✅ Bot responds in group DMs
- ✅ Bot creates and maintains threads
- ✅ Bot handles multiple simultaneous conversations

**In Database:**
```sql
-- Should show multiple entries
SELECT COUNT(*) FROM conversation_logs;

-- Should show your name and email
SELECT DISTINCT user_name, user_email FROM conversation_logs;

-- Should show multiple channels
SELECT COUNT(DISTINCT channel_id) FROM conversation_logs;

-- Should show threaded conversations
SELECT COUNT(DISTINCT thread_ts) FROM conversation_logs WHERE thread_ts IS NOT NULL;
```

**In Terminal Logs:**
```
📨 Slack Event: {"type":"event_callback",...}
💬 Message from user U123: Hello bot!
🤖 Calling RAG API: (mock)
✅ Response sent and logged
📊 Conversation logged: uuid-here
```

### Testing Checklist Summary

| Test Type | Event | Scope | Status |
|-----------|-------|-------|--------|
| Direct Message | `message.im` | `im:history`, `chat:write` | ⬜ |
| Public Channel | `message.channels` | `channels:history`, `chat:write` | ⬜ |
| Private Channel | `message.groups` | `groups:history`, `chat:write` | ⬜ |
| App Mention | `app_mention` | `app_mentions:read`, `chat:write` | ⬜ |
| Group DM | `message.mpim` | `mpim:history`, `chat:write` | ⬜ |
| User Info | All events | `users:read`, `users:read.email` | ⬜ |

## 🎊 You're Ready!

Your Slack bot is now:
- ✅ Listening for messages and mentions
- ✅ Extracting full user context
- ✅ Calling RAG API (mock for now)
- ✅ Responding intelligently
- ✅ Logging everything to PostgreSQL

**Next Steps:**
1. Complete all 10 basic tests
2. Run advanced scenarios
3. Monitor database for analytics
4. Build your RAG API
5. Update `RAG_API_URL` when ready
6. Deploy to production

**Testing Resources:**
- Basic Tests: 10 scenarios covering all events and scopes
- Advanced Tests: 10 scenarios for edge cases
- Verification Queries: 10+ SQL queries to verify functionality
- Troubleshooting: Common issues and solutions

---

**Built with:** NestJS, TypeScript, PostgreSQL, TypeORM

**License:** UNLICENSED
