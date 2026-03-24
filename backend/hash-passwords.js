
const bcrypt = require('bcrypt');
const passwords = ['ali123', 'fatima123', 'usman123', 'saima123', 'bilal123']; // Example passwords
passwords.forEach(async (password, index) => {
  const hashedPassword = await bcrypt.hash(password, 10);
  console.log(`UPDATE CUSTOMER_LOGIN SET C_Password = '${hashedPassword}' WHERE C_ID = ${index + 1};`);
});