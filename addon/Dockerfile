FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY server.js ./
COPY providers ./providers
EXPOSE 7000
CMD ["node", "server.js"]
