FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE=""
ENV VITE_API_BASE=$VITE_API_BASE
ENV VITE_DEPLOY_TARGET=root
RUN npm run build:cloud

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY server ./server
COPY --from=builder /app/dist ./dist
RUN mkdir -p /app/server/data /app/server/uploads /app/certs
EXPOSE 8787
CMD ["node", "server/src/index.mjs"]
