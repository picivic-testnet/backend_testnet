FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --omit=optional
COPY server.js index.html privacy.html documents.js ./
COPY validation-key.txt ./
ENV NODE_ENV=production
EXPOSE 10000
CMD ["node", "server.js"]
