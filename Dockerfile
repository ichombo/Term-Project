FROM node:24-bookworm-slim AS dependencies

WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends g++ make python3 \
    && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install --omit=dev --package-lock=false

FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    ETHEREAL_DB_PATH=/var/lib/ethereal/app.db
WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY app.js package.json ./
COPY config/admins.js ./config/
COPY db/database.js db/schema.sql ./db/
COPY db/migrations/ ./db/migrations/
COPY data/ ./data/
COPY middleware/ ./middleware/
COPY models/ ./models/
COPY public/ ./public/
COPY routes/ ./routes/
COPY scripts/grant-admin.js ./scripts/

RUN install -d -m 0750 -o node -g node /var/lib/ethereal
USER node
EXPOSE 3000
CMD ["node", "app.js"]
