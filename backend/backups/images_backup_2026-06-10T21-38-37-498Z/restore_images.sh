#!/bin/bash
# استعادة الصور من النسخة الاحتياطية
# تاريخ النسخة: 2026-06-10T21:38:40.324Z

echo "🔄 Restoring images from backup..."
cd /root/NileMix_GPS/backend
node restoreImagesFromBackup.js
