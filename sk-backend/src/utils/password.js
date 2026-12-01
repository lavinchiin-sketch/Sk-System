const { randomInt } = require('node:crypto');
const bcrypt = require('bcryptjs');
const hash = (plain) => bcrypt.hash(plain, 10);
const compare = (plain, hashed) => bcrypt.compare(plain, hashed);
function generatePassword(length = 16) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += chars[randomInt(chars.length)];
  return out;
}
module.exports = { hash, compare, generatePassword };
