# 🧪 Slack Bot Testing Guide

Complete guide to test all bot features, scopes, and events.

## 📋 Quick Reference

### Bot Events (5)
1. `message.im` - Direct messages
2. `message.channels` - Public channel messages
3. `message.groups` - Private channel messages
4. `message.mpim` - Group direct messages
5. `app_mention` - When bot is @mentioned

### Bot Scopes (8)
1. `app_mentions:read` - Read mentions
2. `channels:history` - Read public channels
3. `chat:write` - Send messages
4. `groups:history` - Read private channels
5. `im:history` - Read DMs
6. `mpim:history` - Read group DMs
7. `users:read` - Get user info
8. `users:read.email` - Get user emails

## 🚀 Quick Start Testing (5 minutes)

### Test 1: Basic DM
```
1. Open Slack → Apps → Your Bot
2. Send: "Hello bot!"
3. ✅ Bot responds
```

### Test 2: Channel Message
```
1. Go to #general
2. /invite @YourBot
3. Send: "Test message"
4. ✅ Bot responds
```

### Test 3: Mention
```
1. In any channel
2. Send: "@YourBot help"
3. ✅ Bot responds in thread
```

### Test 4: Verify Database
```sql
SELECT * FROM conversation_logs ORDER BY created_at DESC LIMIT 5;
```
✅ Should show your test messages

### Test 5: Check User Context
```sql
SELECT user_name, user_email FROM conversation_logs LIMIT 1;
```
✅ Should show your name and email

## 📝 Complete Testing (30 minutes)

### Test Suite 1: Event Types

#### 1.1 Direct Message (`message.im`)
**Scope:** `im:history`, `chat:write`

```
Steps:
1. Apps → Your Bot → Send "DM test"
2. Send "Another DM"
3. Send "Third message"

Expected:
✅ Bot responds to all 3
✅ All logged to database
✅ User context captured

Verify:
SELECT * FROM conversation_logs WHERE channel_id LIKE 'D%';
```

#### 1.2 Public Channel (`message.channels`)
**Scope:** `channels:history`, `chat:write`

```
Steps:
1. #general → /invite @YourBot
2. Send "Public channel test"
3. Send "Second message"

Expected:
✅ Bot responds in channel
✅ Messages logged
✅ Channel ID starts with 'C'

Verify:
SELECT * FROM conversation_logs WHERE channel_id LIKE 'C%';
```

#### 1.3 Private Channel (`message.groups`)
**Scope:** `groups:history`, `chat:write`

```
Steps:
1. Create private channel (🔒 icon)
2. /invite @YourBot
3. Send "Private test"

Expected:
✅ Bot responds
✅ Privacy maintained
✅ Channel ID starts with 'G'

Verify:
SELECT * FROM conversation_logs WHERE channel_id LIKE 'G%';
```

#### 1.4 App Mention (`app_mention`)
**Scope:** `app_mentions:read`, `chat:write`

```
Steps:
1. In any channel
2. Send "@YourBot hello"
3. Send "@YourBot help me"
4. In thread, send "@YourBot continue"

Expected:
✅ Bot responds in thread
✅ Mention removed from logged text
✅ Thread maintained

Verify:
SELECT * FROM conversation_logs WHERE thread_ts IS NOT NULL;
```

#### 1.5 Group DM (`message.mpim`)
**Scope:** `mpim:history`, `chat:write`

```
Steps:
1. New Message → Add bot + 2 users
2. Send "Group DM test"
3. Have another user send message

Expected:
✅ Bot responds to all
✅ Multiple users tracked
✅ Channel ID starts with 'G'

Verify:
SELECT DISTINCT user_name FROM conversation_logs 
WHERE channel_id LIKE 'G%';
```

### Test Suite 2: User Context

#### 2.1 User Name Extraction
**Scope:** `users:read`

```
Steps:
1. Send any message to bot
2. Check terminal logs

Expected:
💬 Message from user U123ABC: [message]

Verify:
SELECT user_name FROM conversation_logs 
WHERE user_name IS NOT NULL;
```

#### 2.2 User Email Extraction
**Scope:** `users:read.email`

```
Steps:
1. Send message to bot
2. Check database

Expected:
✅ Your email captured

Verify:
SELECT user_email FROM conversation_logs 
WHERE user_email IS NOT NULL;
```

#### 2.3 Multiple Users
```
Steps:
1. Have 3 colleagues send messages
2. Check database

Expected:
✅ All 3 users tracked separately

Verify:
SELECT user_name, user_email, COUNT(*) 
FROM conversation_logs 
GROUP BY user_name, user_email;
```

### Test Suite 3: Threading

#### 3.1 Thread Creation
```
Steps:
1. Channel → "@YourBot start thread"
2. Bot responds in thread
3. Reply in thread: "Continue"

Expected:
✅ All in same thread
✅ Same thread_ts

Verify:
SELECT thread_ts, COUNT(*) 
FROM conversation_logs 
GROUP BY thread_ts 
HAVING COUNT(*) > 1;
```

#### 3.2 Multiple Threads
```
Steps:
1. "@YourBot thread 1"
2. "@YourBot thread 2"
3. Reply in thread 1
4. Reply in thread 2

Expected:
✅ Two separate threads
✅ No mixing

Verify:
SELECT thread_ts, STRING_AGG(user_message, ' | ') 
FROM conversation_logs 
GROUP BY thread_ts;
```

### Test Suite 4: Edge Cases

#### 4.1 Long Messages
```
Steps:
1. Send 1000+ character message
2. Send message with 50+ emojis

Expected:
✅ Bot handles both
✅ No truncation errors
```

#### 4.2 Special Characters
```
Steps:
1. Send: !@#$%^&*()_+{}[]|:;"'<>,.?/
2. Send: `code` and ```code block```

Expected:
✅ Bot processes correctly
✅ No parsing errors
```

#### 4.3 Rapid Messages
```
Steps:
1. Send 10 messages quickly
2. Wait for all responses

Expected:
✅ All 10 responses
✅ Correct order
✅ All logged

Verify:
SELECT COUNT(*) FROM conversation_logs 
WHERE created_at > NOW() - INTERVAL '1 minute';
```

#### 4.4 Concurrent Channels
```
Steps:
1. Open 3 channels
2. Send message in each simultaneously

Expected:
✅ Bot responds to all 3
✅ No delays
✅ Correct channel context
```

## 🔍 Verification Checklist

After testing, verify:

### Database Checks
```sql
-- ✅ All event types present
SELECT 
  CASE 
    WHEN channel_id LIKE 'D%' THEN 'DM'
    WHEN channel_id LIKE 'C%' THEN 'Public Channel'
    WHEN channel_id LIKE 'G%' THEN 'Private/Group'
  END as channel_type,
  COUNT(*) as count
FROM conversation_logs
GROUP BY channel_type;

-- ✅ User context captured
SELECT 
  COUNT(*) as total_messages,
  COUNT(user_name) as with_name,
  COUNT(user_email) as with_email
FROM conversation_logs;

-- ✅ Threading works
SELECT 
  COUNT(DISTINCT thread_ts) as unique_threads,
  COUNT(*) as total_messages
FROM conversation_logs
WHERE thread_ts IS NOT NULL;

-- ✅ Multiple users tracked
SELECT COUNT(DISTINCT user_id) as unique_users
FROM conversation_logs;
```

### Terminal Log Checks
Look for:
```
✅ 📨 Slack Event: {...}
✅ 💬 Message from user U123: [message]
✅ 🤖 Calling RAG API: (mock)
✅ ✅ Response sent and logged
✅ 📊 Conversation logged: [uuid]
```

### Slack Checks
Verify in Slack:
- ✅ Bot responds in DMs
- ✅ Bot responds in channels
- ✅ Bot responds to mentions
- ✅ Bot creates threads
- ✅ Bot maintains context
- ✅ No duplicate responses
- ✅ No missed messages

## 📊 Test Results Template

```
Date: ___________
Tester: ___________

Event Types:
[ ] message.im - DM
[ ] message.channels - Public
[ ] message.groups - Private
[ ] message.mpim - Group DM
[ ] app_mention - Mentions

Scopes:
[ ] app_mentions:read
[ ] channels:history
[ ] chat:write
[ ] groups:history
[ ] im:history
[ ] mpim:history
[ ] users:read
[ ] users:read.email

Features:
[ ] User context extraction
[ ] Threading
[ ] Multiple channels
[ ] Error handling
[ ] Rapid messages

Database:
[ ] All messages logged
[ ] User info captured
[ ] Threads tracked
[ ] No duplicates

Issues Found:
_______________________
_______________________

Notes:
_______________________
_______________________
```

## 🚨 Common Issues

### Issue: Bot not responding in channel
**Solution:**
1. Check bot is invited: `/invite @YourBot`
2. Verify `channels:history` scope
3. Check Event Subscriptions enabled

### Issue: User name/email is null
**Solution:**
1. Verify `users:read` and `users:read.email` scopes
2. Reinstall app to update scopes
3. Check Slack API permissions

### Issue: Threads not working
**Solution:**
1. Verify `thread_ts` in event payload
2. Check bot responds with `thread_ts`
3. Verify database logs `thread_ts`

### Issue: Private channel access denied
**Solution:**
1. Verify `groups:history` scope
2. Invite bot to private channel
3. Check bot permissions

## 🎯 Success Criteria

All tests pass when:

1. **All 5 event types work** ✅
2. **All 8 scopes functional** ✅
3. **User context captured** ✅
4. **Threading works** ✅
5. **Database logging complete** ✅
6. **No errors in logs** ✅
7. **Multiple channels work** ✅
8. **Edge cases handled** ✅

## 📚 Additional Resources

- **README.md** - Complete setup guide
- **QUICK_REFERENCE.md** - Quick commands
- **REFACTORING_SUMMARY.md** - Code structure

---

**Happy Testing!** 🚀
