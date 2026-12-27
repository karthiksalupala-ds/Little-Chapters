FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --include=dev

COPY . .

ENV DATABASE_URL=file:/tmp/little-chapters-build.db
RUN npx prisma generate --schema prisma/schema.prisma
RUN npm run build

FROM node:22-bookworm-slim AS runner

WORKDIR /app
COPY --from=builder /app /app

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["npm", "run", "start:production"]
