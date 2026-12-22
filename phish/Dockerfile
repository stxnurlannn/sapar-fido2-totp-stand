FROM node:22-alpine
WORKDIR /phish
ENV NODE_ENV=production
COPY package.json ./
COPY src ./src
USER node
EXPOSE 4000
CMD ["node", "src/phish.js"]
