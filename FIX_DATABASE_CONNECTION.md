# 🔧 Database Connection Fix

## Problem
PostgreSQL is running on port **5433**, not the default **5432**.

## Solution

Edit your `.env` file and change the port:

**Current (WRONG):**
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lea_browser?schema=public"
```

**Fixed (CORRECT):**
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/lea_browser?schema=public"
```

## Quick Fix Command

```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser

# Update the DATABASE_URL in .env
sed -i 's/:5432\//:5433\//' .env

# Verify the change
grep DATABASE_URL .env

# Now try again
npm run db:generate
npm run db:push
```

## Manual Fix

```bash
cd /home/daniel/Desktop/Opera_LEA/lea-browser
nano .env
```

Change line:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lea_browser?schema=public"
```

To:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/lea_browser?schema=public"
```

Save (Ctrl+O, Enter) and exit (Ctrl+X).

## Test Connection

```bash
# Test PostgreSQL connection directly
psql -h localhost -p 5433 -U postgres -d lea_browser -c "SELECT 1;"

# If that works, then run Prisma
npm run db:generate
npm run db:push
npm run test:db
```

## Why Port 5433?

Your PostgreSQL installation is configured to use port 5433 instead of the default 5432. This is common when:
- Multiple PostgreSQL versions are installed
- Another service is using port 5432
- Custom PostgreSQL configuration

This is fine! Just use 5433 everywhere.

---

**After fixing, run:**
```bash
npm run db:generate && npm run db:push && npm run test:db
```

Should work! 🚀

