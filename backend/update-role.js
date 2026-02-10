const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('database.sqlite');

db.serialize(() => {
  db.run("UPDATE users SET role = 'admin' WHERE username = 'admin'", (err) => {
    if (err) {
      console.error('Error updating role:', err);
    } else {
      console.log('User role updated to admin successfully');
    }
  });
});

db.close();
