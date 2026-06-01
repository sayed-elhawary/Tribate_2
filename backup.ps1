$Date = Get-Date -Format "yyyy-MM-dd_HH-mm"
$BackupPath = "D:\MongoBackups\$Date"

# لو المسار مش موجود
New-Item -ItemType Directory -Force -Path $BackupPath | Out-Null

# تنفيذ النسخة الاحتياطية
mongodump --uri="mongodb://127.0.0.1:27017/nilemix" --out="$BackupPath"

Write-Host "✅ Backup Completed: $BackupPath"