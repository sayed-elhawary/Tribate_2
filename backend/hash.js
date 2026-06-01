// backend/hash.js
const bcrypt = require('bcryptjs');

// كلمة المرور التي تريد تشفيرها
const password = 'admin123';

// إنشاء الهاش
const hash = bcrypt.hashSync(password, 10);

console.log('========================================');
console.log('🔐 Password Hashing Result');
console.log('========================================');
console.log('Original Password:', password);
console.log('Generated Hash:   ', hash);
console.log('========================================');
console.log('You can now use this hash in your database');
console.log('========================================');