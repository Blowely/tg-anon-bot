FROM node:20-alpine

WORKDIR /app

# Установка build-зависимостей для нативных модулей
RUN apk add --no-cache python3 make g++

# Установка зависимостей
COPY package*.json ./
RUN npm install

# Копирование исходников
COPY . .

# Сборка TypeScript
RUN npm run build

# Запуск
CMD ["npm", "start"]

