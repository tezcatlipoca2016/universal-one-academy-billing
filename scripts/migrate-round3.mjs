import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const conn = await mysql.createConnection(process.env.DATABASE_URL);

try {
  console.log("Adding tuition columns to students table...");
  // Add tuitionTier column
  await conn.execute(`
    ALTER TABLE students
    ADD COLUMN IF NOT EXISTS tuitionTier ENUM(
      'full','discount_10','discount_20','discount_25',
      'discount_50','discount_75','full_scholarship'
    ) NOT NULL DEFAULT 'full'
  `).catch(() => console.log("tuitionTier column may already exist, skipping"));

  await conn.execute(`
    ALTER TABLE students
    ADD COLUMN IF NOT EXISTS discountPercent DECIMAL(5,2) NOT NULL DEFAULT 0
  `).catch(() => console.log("discountPercent column may already exist, skipping"));

  await conn.execute(`
    ALTER TABLE students
    ADD COLUMN IF NOT EXISTS monthlyTuitionAmount DECIMAL(10,2) NOT NULL DEFAULT 15000
  `).catch(() => console.log("monthlyTuitionAmount column may already exist, skipping"));

  await conn.execute(`
    ALTER TABLE students
    ADD COLUMN IF NOT EXISTS isScholarship TINYINT(1) NOT NULL DEFAULT 0
  `).catch(() => console.log("isScholarship column may already exist, skipping"));

  console.log("Creating scholarships table...");
  await conn.execute(`
    CREATE TABLE IF NOT EXISTS scholarships (
      id INT AUTO_INCREMENT PRIMARY KEY,
      studentId INT NOT NULL,
      parentId INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      tuitionTier ENUM('full','discount_10','discount_20','discount_25','discount_50','discount_75','full_scholarship') NOT NULL DEFAULT 'full_scholarship',
      discountPercent DECIMAL(5,2) NOT NULL DEFAULT 100,
      startDate TIMESTAMP NOT NULL,
      endDate TIMESTAMP NULL,
      status ENUM('active','warning','probation','revoked','expired') NOT NULL DEFAULT 'active',
      conditions TEXT,
      notes TEXT,
      grantedBy INT NULL,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (studentId) REFERENCES students(id),
      FOREIGN KEY (parentId) REFERENCES parents(id)
    )
  `);

  console.log("Creating scholarshipViolations table...");
  await conn.execute(`
    CREATE TABLE IF NOT EXISTS scholarshipViolations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      scholarshipId INT NOT NULL,
      studentId INT NOT NULL,
      parentId INT NOT NULL,
      violationType ENUM('late_payment','non_payment_inscription','non_payment_books','excessive_tardiness','low_academic_production','behavioral_issue','attendance','other') NOT NULL,
      severity ENUM('minor','moderate','major','critical') NOT NULL DEFAULT 'minor',
      description TEXT NOT NULL,
      occurredAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      warningEmailSent TINYINT(1) NOT NULL DEFAULT 0,
      warningEmailSentAt TIMESTAMP NULL,
      warningEmailLanguage ENUM('en','es') NOT NULL DEFAULT 'en',
      warningEmailContent TEXT,
      resolvedAt TIMESTAMP NULL,
      resolvedNotes TEXT,
      recordedBy INT NULL,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (scholarshipId) REFERENCES scholarships(id),
      FOREIGN KEY (studentId) REFERENCES students(id),
      FOREIGN KEY (parentId) REFERENCES parents(id)
    )
  `);

  console.log("Migration complete!");
} catch (err) {
  console.error("Migration error:", err);
} finally {
  await conn.end();
}
