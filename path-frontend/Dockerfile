# Stage 1: Build the React Application
FROM node:20-alpine AS build

# Install pnpm globally
RUN npm install -g pnpm

WORKDIR /app

# Copy package lockfiles and workspace configs
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.json ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-ui/package.json ./packages/shared-ui/
COPY packages/shared-api/package.json ./packages/shared-api/
COPY apps/dashboard/package.json ./apps/dashboard/

# Configure pnpm to ignore scripts checks during setup
RUN pnpm config set ignore-scripts true

# Install monorepo dependencies
RUN pnpm install --frozen-lockfile

# Copy the rest of the source directories
COPY packages/ ./packages/
COPY apps/ ./apps/

# Define build arguments for injected client environment variables
ARG VITE_API_GATEWAY_URL=http://localhost:8080
ARG PUBLIC_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV VITE_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV PUBLIC_API_GATEWAY_URL=$PUBLIC_API_GATEWAY_URL

ARG VITE_TURNSTILE_SITE_KEY
ARG PUBLIC_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
ENV PUBLIC_TURNSTILE_SITE_KEY=$PUBLIC_TURNSTILE_SITE_KEY

ARG VITE_SKIP_SERVER_WARMUP=false
ARG PUBLIC_SKIP_SERVER_WARMUP=$VITE_SKIP_SERVER_WARMUP
ENV VITE_SKIP_SERVER_WARMUP=$VITE_SKIP_SERVER_WARMUP
ENV PUBLIC_SKIP_SERVER_WARMUP=$PUBLIC_SKIP_SERVER_WARMUP

# Build all workspace applications
RUN pnpm run build

# Stage 2: Serve the build directory using Nginx
FROM nginx:alpine

# Copy custom Nginx configuration for single-page application routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build output to Nginx document root
COPY --from=build /app/apps/dashboard/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
