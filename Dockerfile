FROM node:20-alpine

WORKDIR /app

ENV CYPRESS_INSTALL_BINARY=0

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8080

CMD ["npm", "start"]