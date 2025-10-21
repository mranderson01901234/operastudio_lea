# Database Setup Guide

## Quick Setup (Automated)

Run the setup script:
```bash
./setup-database.sh
```

This will:
1. Check if PostgreSQL is running
2. Create the `lea_browser` database
3. Create .env file with database connection
4. Generate Prisma Client
5. Run database migrations
6. Test the connection

---

## Manual Setup

### Option 1: Local PostgreSQL

**Step 1: Create Database**
```bash
# Create database
createdb lea_browser

# Or using psql
psql -U postgres
CREATE DATABASE lea_browser;
\q
```

**Step 2: Create .env File**
```bash
cd lea-browser
cp env.sample .env
```

Edit `.env` and set:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lea_browser?schema=public"
```

**Step 3: Generate Prisma Client**
```bash
npm run db:generate
# or
npx prisma generate
```

**Step 4: Run Migrations**
```bash
npm run db:push
# or
npx prisma db push
```

**Step 5: Test Connection**
```bash
npm run test:db
# or
npx tsx scripts/test-database.ts
```

---

### Option 2: Hosted PostgreSQL (Neon/Supabase)

#### Using Neon (Recommended for Development)

1. **Sign up at [neon.tech](https://neon.tech)**

2. **Create a new project**
   - Project name: `lea-browser`
   - Region: Choose closest to you

3. **Copy connection string**
   - It will look like: `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb`

4. **Update .env**
   ```
   DATABASE_URL="postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"
   ```

5. **Run setup**
   ```bash
   cd lea-browser
   npm run db:generate
   npm run db:push
   npm run test:db
   ```

#### Using Supabase

1. **Sign up at [supabase.com](https://supabase.com)**

2. **Create new project**
   - Project name: `lea-browser`
   - Database password: (save this!)
   - Region: Choose closest

3. **Get connection string**
   - Go to Settings → Database
   - Copy the "Connection string" (URI format)
   - Replace `[YOUR-PASSWORD]` with your actual password

4. **Update .env**
   ```
   DATABASE_URL="postgresql://postgres:your-password@db.xxx.supabase.co:5432/postgres"
   ```

5. **Run setup**
   ```bash
   cd lea-browser
   npm run db:generate
   npm run db:push
   npm run test:db
   ```

---

## Verify Setup

### Check Database Connection
```bash
cd lea-browser
npm run test:db
```

Should output:
```
✓ Database connected successfully
✓ Prisma Client generated
✓ Tables created
✓ Ready to use!
```

### Check Prisma Studio (Optional)
```bash
npx prisma studio
```

Opens browser at `http://localhost:5555` to view database.

---

## Troubleshooting

### "PostgreSQL is not running"
```bash
# Start PostgreSQL (Ubuntu/Debian)
sudo systemctl start postgresql

# Or (macOS with Homebrew)
brew services start postgresql@14
```

### "Database does not exist"
```bash
createdb lea_browser
```

### "Permission denied"
```bash
# Grant permissions
sudo -u postgres psql
GRANT ALL PRIVILEGES ON DATABASE lea_browser TO your_user;
\q
```

### "Prisma Client not generated"
```bash
cd lea-browser
npx prisma generate
```

### "Migration failed"
```bash
# Reset database and try again
npx prisma migrate reset
npx prisma db push
```

---

## Database Schema

The migration creates these tables:
- `users` - User accounts
- `user_settings` - User preferences
- `conversations` - Chat conversations
- `messages` - Chat messages
- `memories` - User memories (with vector embeddings)
- `memory_usage` - Memory usage tracking
- `documents` - Uploaded documents
- `document_chunks` - Document chunks with embeddings
- `collections` - Document collections
- `notepads` - User notes

All tables include:
- Proper indexes for performance
- Foreign key constraints
- Cascading deletes where appropriate
- Updated_at triggers

---

## Next Steps

After database setup:

1. **Add API Keys** to `.env`:
   ```
   OPENAI_API_KEY="sk-..."
   ANTHROPIC_API_KEY="sk-ant-..."
   ```

2. **Start Development Server**:
   ```bash
   cd lea-browser
   npm run dev
   ```

3. **Test API Endpoints**:
   - Memory: `http://localhost:3000/api/memory?userId=test`
   - Conversations: `http://localhost:3000/api/conversations?userId=test`
   - Health: `http://localhost:3000/api/health`

---

## Database Management

### View Database
```bash
npx prisma studio
```

### Reset Database
```bash
npx prisma migrate reset
```

### Backup Database
```bash
pg_dump lea_browser > backup.sql
```

### Restore Database
```bash
psql lea_browser < backup.sql
```

---

## Environment Variables

Complete `.env` template:

```bash
# Database
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"

# API Keys (get from respective services)
OPENAI_API_KEY="sk-..."                                    # Required for embeddings
ANTHROPIC_API_KEY="sk-ant-..."                             # Optional

# Clerk Authentication (Week 2)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."

# App Config
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

---

## Performance Tips

### Connection Pooling

Already configured in `lib/database/prisma.ts`:
```typescript
const prisma = new PrismaClient({
  log: ['error', 'warn'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});
```

### Indexes

All critical indexes are created by migration:
- User queries: `idx_conversations_user_updated`
- Memory searches: `idx_memories_content_fts` (full-text)
- Message loading: `idx_messages_conversation_created`

### Query Optimization

Use the query cache:
```typescript
import { queryCache } from '@/lib/cache/query-cache';

// Cache is automatically invalidated on updates
```

---

## Security Notes

1. **Never commit .env** - Already in `.gitignore`
2. **Use strong passwords** for production databases
3. **Enable SSL** for hosted databases (add `?sslmode=require`)
4. **Rotate credentials** regularly
5. **Use connection pooling** (already configured)

---

## Support

If you encounter issues:
1. Check PostgreSQL is running: `pg_isready`
2. Test connection: `psql postgresql://...` 
3. View Prisma logs: Set `log: ['query']` in prisma.ts
4. Check migrations: `npx prisma migrate status`

---

**Status:** Ready for setup  
**Next:** Run `./setup-database.sh` or follow manual steps

