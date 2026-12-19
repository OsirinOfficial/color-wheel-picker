FROM node:20-alpine

WORKDIR /app

# Najpierw zależności, dzięki temu warstwa jest pamiętana w cache
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8080

CMD ["npm", "start"]