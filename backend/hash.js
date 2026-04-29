const bcrypt = require('bcrypt');
const saltRounds = 10;

const plainPassword = "Asha@1234";

bcrypt.hash(plainPassword, saltRounds, (err, hash) => {
  if (err) {
    console.error("Error hashing password:", err);
  } else {
    console.log("Hashed password:", hash); // This prints the hashed password
  }
});