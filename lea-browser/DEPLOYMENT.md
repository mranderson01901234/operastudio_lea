# LEA Browser - Deployment Guide

## Overview

This guide covers the deployment of the LEA Browser application with the complete memory optimization system.

## Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Redis (optional, for caching)
- Environment variables configured

## Environment Variables

Create a `.env.production` file with:

```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/lea_browser_prod"

# API Keys
OPENAI_API_KEY="your_openai_api_key_here"
ANTHROPIC_API_KEY="your_anthropic_api_key_here"

# Authentication (if using Clerk)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
CLERK_SECRET_KEY="your_clerk_secret_key"

# App Configuration
NEXT_PUBLIC_APP_URL="https://your-domain.com"
NODE_ENV="production"

# Optional: Redis for caching
REDIS_URL="redis://localhost:6379"
```

## Database Setup

1. **Create Production Database:**
```sql
CREATE DATABASE lea_browser_prod;
```

2. **Run Migrations:**
```bash
npm run db:migrate
```

3. **Verify Schema:**
```bash
npm run test:db
```

## Build and Deploy

### Option 1: Vercel (Recommended)

1. **Connect Repository:**
   - Link your GitHub repository to Vercel
   - Set environment variables in Vercel dashboard

2. **Deploy:**
   ```bash
   npm run build
   vercel --prod
   ```

### Option 2: Docker

1. **Create Dockerfile:**
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

2. **Build and Run:**
```bash
docker build -t lea-browser .
docker run -p 3000:3000 lea-browser
```

### Option 3: Traditional Server

1. **Build Application:**
```bash
npm run build
```

2. **Start Production Server:**
```bash
npm start
```

## Performance Optimizations

### Database Optimizations

1. **Connection Pooling:**
   - Already configured in `prisma.ts`
   - Adjust pool size based on load

2. **Indexes:**
   - GIN index for full-text search
   - Composite indexes for common queries
   - All indexes are created via migration

3. **Query Optimization:**
   - Use Prisma query optimization
   - Implement query caching where appropriate

### Memory System Optimizations

1. **Embedding Storage:**
   - Embeddings are stored in database (99% cost reduction)
   - Consistent OpenAI embeddings regardless of user's LLM choice

2. **Cache Strategy:**
   - In-memory caching with tag-based invalidation
   - Configurable TTL and size limits

3. **Background Jobs:**
   - Memory consolidation runs daily
   - Feedback processing runs every 30 minutes
   - Analytics generation runs daily

## Monitoring

### Health Checks

- **Health Endpoint:** `/api/health`
- **Metrics:** Database latency, cache hit rate, memory usage

### Analytics

- **Analytics Endpoint:** `/api/analytics/memory`
- **Export:** CSV and JSON formats
- **Real-time:** Memory usage, feedback rates, quality metrics

### Background Jobs

- **Job Status:** `/api/jobs`
- **Manual Triggers:** Available via API
- **Logging:** Comprehensive job execution logs

## Security Considerations

1. **Environment Variables:**
   - Never commit API keys
   - Use secure key management

2. **Database Security:**
   - Use connection pooling
   - Implement proper access controls
   - Regular security updates

3. **API Security:**
   - Rate limiting implemented
   - Input validation on all endpoints
   - PII detection and filtering

## Scaling Considerations

### Horizontal Scaling

1. **Stateless Design:**
   - All state stored in database
   - No server-side session dependencies

2. **Load Balancing:**
   - Use multiple app instances
   - Database connection pooling handles concurrent connections

### Vertical Scaling

1. **Memory Usage:**
   - Monitor cache size
   - Adjust cache limits based on available memory

2. **Database Performance:**
   - Monitor query performance
   - Add indexes as needed
   - Consider read replicas for analytics

## Backup Strategy

1. **Database Backups:**
   - Daily automated backups
   - Point-in-time recovery capability

2. **Application Data:**
   - Export functionality for user data
   - GDPR compliance features

## Maintenance

### Regular Tasks

1. **Weekly:**
   - Review analytics reports
   - Check job execution logs
   - Monitor performance metrics

2. **Monthly:**
   - Database maintenance
   - Security updates
   - Performance optimization review

### Troubleshooting

1. **Common Issues:**
   - Check health endpoint for system status
   - Review job logs for background task issues
   - Monitor database connection pool usage

2. **Performance Issues:**
   - Check cache hit rates
   - Review slow query logs
   - Monitor memory usage patterns

## Support

For issues or questions:
- Check health endpoint: `/api/health`
- Review job status: `/api/jobs`
- Export analytics for analysis: `/api/analytics/memory`

## Feature Flags

The system includes several configurable features:
- Memory extraction frequency
- Consolidation time windows
- Cache TTL settings
- Background job schedules

All can be configured via environment variables or API endpoints.
