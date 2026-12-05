FROM node:20-alpine

RUN apk add --no-cache python3 make g++ fontconfig ttf-dejavu

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
RUN mkdir -p data

EXPOSE 3000
CMD ["node", "server.js"]
