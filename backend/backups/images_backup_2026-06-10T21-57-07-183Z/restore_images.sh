#!/bin/bash
# استعادة الصور من النسخة الاحتياطية
# تاريخ النسخة: 2026-06-10T21:57:08.686Z

echo "🔄 Restoring images from backup..."
cd /root/NileMix_GPS/backend
node restoreImagesFromBackup.js
