FROM node:22-alpine
WORKDIR /app
COPY services/api/package.json ./package.json
RUN npm install --omit=dev
COPY services/api/server.js ./server.js
ENV NODE_ENV=production
EXPOSE 8080
CMD ["npm","start"]
