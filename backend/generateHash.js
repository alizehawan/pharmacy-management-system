const bcrypt = require('bcrypt');

const plaintextPasswords = [
  { email: 'ahmed.malik@pharmacy.com', password: 'ahmed123' },
  { email: 'sana.iqbal@pharmacy.com', password: 'sana123' },
  { email: 'hamza.butt@pharmacy.com', password: 'hamza123' },
  { email: 'bilal.hassan@pharmacy.com', password: 'bilal123' }
];

(async () => {
  for (const { email, password } of plaintextPasswords) {
    try {
      const hash = await bcrypt.hash(password, 10);
      console.log(`Email: ${email}, Password: ${password}, Hash: ${hash}`);
    } catch (err) {
      console.error(`Error generating hash for ${email}:`, err);
    }
  }
})();