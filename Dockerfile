# Production image using pre-built Next.js output
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Install all deps (needed for next binary)
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# Copy built output and required runtime files
COPY .next ./.next
COPY public ./public
COPY next.config.js ./

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget --spider -q http://localhost:3000 || exit 1
CMD ["npm", "start"]
