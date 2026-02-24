import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const conn = await mysql.createConnection(DATABASE_URL);

const migrations = [
  // Add pause columns to paymentReminders
  `ALTER TABLE paymentReminders 
   MODIFY COLUMN status ENUM('pending','sent','failed','skipped','paused') NOT NULL DEFAULT 'pending'`,
  `ALTER TABLE paymentReminders 
   ADD COLUMN IF NOT EXISTS pausedAt TIMESTAMP NULL,
   ADD COLUMN IF NOT EXISTS pauseReason TEXT NULL,
   ADD COLUMN IF NOT EXISTS pausedBy INT NULL`,
  // Create messageTemplates table
  `CREATE TABLE IF NOT EXISTS messageTemplates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    channel ENUM('email','whatsapp') NOT NULL,
    language ENUM('en','es','both') NOT NULL DEFAULT 'en',
    subject VARCHAR(500) NULL,
    body TEXT NOT NULL,
    variables JSON NULL,
    isDefault BOOLEAN NOT NULL DEFAULT FALSE,
    category ENUM('reminder','receipt','thank_you','bulk','general') NOT NULL DEFAULT 'general',
    createdBy INT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  // Create bulkEmailJobs table
  `CREATE TABLE IF NOT EXISTS bulkEmailJobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    subject VARCHAR(500) NOT NULL,
    body TEXT NOT NULL,
    channel ENUM('email','whatsapp','both') NOT NULL DEFAULT 'email',
    templateId INT NULL,
    recipientCount INT NOT NULL DEFAULT 0,
    sentCount INT NOT NULL DEFAULT 0,
    status ENUM('draft','sending','completed','failed') NOT NULL DEFAULT 'draft',
    sentBy INT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completedAt TIMESTAMP NULL
  )`,
  // Create bulkEmailRecipients table
  `CREATE TABLE IF NOT EXISTS bulkEmailRecipients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobId INT NOT NULL,
    parentId INT NOT NULL,
    status ENUM('pending','sent','failed') NOT NULL DEFAULT 'pending',
    errorMessage TEXT NULL,
    sentAt TIMESTAMP NULL
  )`,
];

for (const sql of migrations) {
  try {
    await conn.execute(sql);
    console.log("✓ OK:", sql.slice(0, 60).replace(/\n/g, " ").trim());
  } catch (err) {
    if (err.code === "ER_DUP_FIELDNAME" || err.message?.includes("Duplicate column")) {
      console.log("⚠ Already exists (skip):", sql.slice(0, 60).replace(/\n/g, " ").trim());
    } else {
      console.error("✗ FAILED:", err.message);
      console.error("SQL:", sql);
    }
  }
}

await conn.end();
console.log("Migration complete.");
