FROM node:20-alpine as build
WORKDIR /app

# نسخ package files
COPY package*.json ./

# الحل: استخدم npm install بدلاً من npm ci
RUN npm install

# نسخ باقي الملفات
COPY . .

# إعدادات البناء
ENV CI=false
ENV DISABLE_ESLINT_PLUGIN=true
ENV REACT_APP_API_URL=http://192.168.1.172:5000

RUN npm run build

# مرحلة nginx
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
