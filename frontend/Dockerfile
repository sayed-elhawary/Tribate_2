FROM node:20-alpine as build
WORKDIR /app

# نسخ package files
COPY package*.json ./

# تثبيت dependencies
RUN npm install

# نسخ باقي الملفات
COPY . .

# إعدادات البناء (نستخدم URL الكامل)
ENV CI=false
ENV DISABLE_ESLINT_PLUGIN=true
ENV REACT_APP_API_URL=http://153.92.223.129:5001

# بناء التطبيق
RUN npm run build

# مرحلة nginx
FROM nginx:alpine

# إنشاء مجلد uploads
RUN mkdir -p /usr/share/nginx/html/uploads

# نسخ ملفات build
COPY --from=build /app/build /usr/share/nginx/html

# نسخ إعدادات nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# صلاحيات المجلد
RUN chmod -R 755 /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
