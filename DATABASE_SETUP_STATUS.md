# Database Setup - Current Status

**Date:** October 21, 2025  
**Status:** 🟡 Database Created - Needs .env Configuration

---

## ✅ **What's Done:**

1. ✅ **PostgreSQL is running**
2. ✅ **Database `lea_browser` created**
3. ✅ **Setup script created** (`setup-database.sh`)
4. ✅ **Setup guide created** (`DATABASE_SETUP_GUIDE.md`)

---

## 🔴 **What's Needed:**

### **Critical: Create .env File**

The `.env` file is protected by `.gitignore` (as it should be), so you need to create it manually.

**Option 1: Copy from sample**
```bash
cd lea-browser
cp env.sample .env
```

**Option 2: Create manually**
```bash
cd lea-browser
nano .env
```

Then paste this content:

```bash
# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lea_browser?schema=public"

# OpenAI API Configuration (ALWAYS used for embeddings)
OPENAI_API_KEY=""

# Anthropic API Configuration (optional, for Claude)
ANTHROPIC_API_KEY=""

# Clerk Authentication (Week 2)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=""
CLERK_SECRET_KEY=""

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

**Important Notes:**
- Update `postgres:postgres` if your PostgreSQL has different credentials
- API keys can be left empty for now (we'll add them in Week 2-3)
- The database URL points to the `lea_browser` database we just created

---

## 📋 **Next Steps:**

### **Step 1: Create .env File**
```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser
cp env.sample .env
```

Then edit the DATABASE_URL if needed (default should work).

### **Step 2: Generate Prisma Client**
```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser
npm run db:generate
```

This will:
- Read your Prisma schema
- Generate TypeScript types
- Create the Prisma Client
- Save to `app/generated/prisma/`

### **Step 3: Run Database Migrations**
```bash
npm run db:push
```

This will:
- Connect to PostgreSQL
- Create all tables
- Set up indexes
- Create triggers
- Apply the schema from `prisma/schema.prisma`

### **Step 4: Test Database Connection**
```bash
npm run test:db
```

Should output:
```
✓ Database connected
✓ Can query database
✓ Tables created
✓ Ready!
```

---

## 🚀 **Quick Command Sequence:**

```bash
# Navigate to project
cd /home/daniel/Desktop/Opera_LEA/lea-browser

# Create .env file
cp env.sample .env

# Generate Prisma Client
npm run db:generate

# Run migrations
npm run db:push

# Test connection
npm run test:db

# Start dev server (optional)
npm run dev
```

---

## 🔍 **Verify Setup:**

After running migrations, you can verify with:

### **Check Tables Created:**
```bash
sudo -u postgres psql lea_browser -c "\dt"
```

Should show:
```
Schema |       Name        | Type  |  Owner
--------+-------------------+-------+----------
public | users             | table | postgres
public | user_settings     | table | postgres
public | conversations     | table | postgres
public | messages          | table | postgres
public | memories          | table | postgres
public | memory_usage      | table | postgres
public | documents         | table | postgres
public | document_chunks   | table | postgres
public | collections       | table | postgres
public | notepads          | table | postgres
```

### **Prisma Studio (Optional):**
```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser
npx prisma studio
```

Opens browser at `http://localhost:5555` to view/edit database visually.

---

## ❓ **Troubleshooting:**

### **"Can't connect to database"**
Check DATABASE_URL in .env matches your PostgreSQL setup:
```bash
# Test connection manually
sudo -u postgres psql -l | grep lea_browser
```

### **"Prisma Client not found"**
```bash
cd lea-browser
npm run db:generate
```

### **"Migration failed"**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Check database exists
sudo -u postgres psql -l | grep lea_browser

# Try pushing schema again
npm run db:push
```

---

## 📊 **What Happens During Migration:**

The migration (`prisma/migrations/001_initial_memory_system.sql`) will:

1. **Enable Extensions:**
   - `pg_trgm` for similarity searches

2. **Create Tables:**
   - Users & authentication
   - Conversations & messages
   - Memories with vector embeddings
   - Documents with RAG support
   - Collections & notepads

3. **Create Indexes:**
   - Full-text search on memories
   - Performance indexes on all tables
   - Unique constraints where needed

4. **Create Triggers:**
   - Auto-update `updated_at` timestamps
   - Maintain data integrity

5. **Set Up Relations:**
   - Foreign keys with cascade
   - Proper constraints

---

## ✅ **Success Indicators:**

You'll know it worked when:

1. ✅ Prisma Client generates without errors
2. ✅ Migration completes successfully
3. ✅ Test script connects to database
4. ✅ Tables are created and visible
5. ✅ API routes can query database

---

## 🎯 **After Database Setup:**

Once database is working, we'll:

1. **Test API Endpoints** (Day 4-5)
   - Test memory CRUD
   - Test conversation CRUD
   - Test message persistence
   - Verify caching works

2. **Performance Testing**
   - Query speeds
   - Pagination
   - Search functionality

3. **Move to Week 2**
   - Authentication integration
   - Clerk setup
   - Protected routes

---

**Current Status:** 🟡 **READY - NEEDS .env FILE**

**Next Action:** Create `.env` file in `lea-browser/` directory

**Time Estimate:** 5-10 minutes to complete setup

---

**Commands to run right now:**

```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser
cp env.sample .env
npm run db:generate
npm run db:push
npm run test:db
```

Then we're ready for testing! 🚀

