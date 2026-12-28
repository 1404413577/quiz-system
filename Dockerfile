FROM node:24-bookworm-slim AS build

WORKDIR /app

ARG REPO_OWNER=1404413577
ARG REPO_NAME=quiz-system
ARG BRANCH=master
ARG NPM_REGISTRY=https://registry.npmmirror.com

RUN apt-get update \
  && apt-get install -y --no-install-recommends curl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && curl -fsSL "https://codeload.github.com/${REPO_OWNER}/${REPO_NAME}/tar.gz/refs/heads/${BRANCH}" -o /tmp/src.tar.gz \
  && tar -xzf /tmp/src.tar.gz --strip-components=1 -C /app \
  && rm /tmp/src.tar.gz

RUN npm ci --no-audit --no-fund --registry=${NPM_REGISTRY} \
  && npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
