import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

console.log("Running Round 5 migration: teamInvites, attendance tables...");

// 1. Modify users.role to add super_admin
try {
  await db.execute(`ALTER TABLE users MODIFY COLUMN role ENUM('user','admin','super_admin','staff') NOT NULL DEFAULT 'user'`);
  console.log("✓ users.role enum updated with super_admin and staff");
} catch (e) {
  console.log("  users.role already updated or error:", e.message);
}

// 2. Create teamInvites table
try {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS teamInvites (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(320) NOT NULL,
      role ENUM('super_admin','admin','staff') NOT NULL DEFAULT 'staff',
      token VARCHAR(128) NOT NULL UNIQUE,
      invitedBy INT REFERENCES users(id),
      inviterName VARCHAR(255),
      status ENUM('pending','accepted','revoked','expired') NOT NULL DEFAULT 'pending',
      acceptedBy INT REFERENCES users(id),
      acceptedAt TIMESTAMP NULL,
      expiresAt TIMESTAMP NOT NULL,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("✓ teamInvites table created");
} catch (e) {
  console.log("  teamInvites:", e.message);
}

// 3. Create attendance table
try {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      studentId INT NOT NULL REFERENCES students(id),
      parentId INT NOT NULL REFERENCES parents(id),
      date VARCHAR(10) NOT NULL,
      status ENUM('present','absent','tardy','excused','holiday') NOT NULL,
      notes TEXT,
      notificationSent BOOLEAN NOT NULL DEFAULT FALSE,
      notificationSentAt TIMESTAMP NULL,
      notificationChannel ENUM('email','whatsapp','both'),
      recordedBy INT REFERENCES users(id),
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_student_date (studentId, date)
    )
  `);
  console.log("✓ attendance table created");
} catch (e) {
  console.log("  attendance:", e.message);
}

await db.end();
console.log("Round 5 migration complete.");
