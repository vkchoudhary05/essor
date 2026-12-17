# API-only image (for example api.essorcompliance.com). The server detects that no
# frontend build is present and serves only the API. To serve the website from the
# same process, build from the repository root instead and run `npm start` there.
FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ENV NODE_ENV=production
ENV PORT=5000
ENV HOST=0.0.0.0
EXPOSE 5000
CMD ["npm", "start"]
