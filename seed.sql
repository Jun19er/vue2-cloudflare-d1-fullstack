-- Seed data: one-time initial admin account for the `users` table.
-- Run this ONCE after schema.sql has created the tables, e.g.:
--   npx wrangler d1 execute ledger-db --file=./seed.sql
--
-- Login: username = admin, password = admin123
-- IMPORTANT: change this password immediately after first login
-- (edit the user in 用户管理 and set a new password), then consider
-- deleting/rotating this seed file so the hash isn't left in the repo.

INSERT INTO users (username, password_hash, salt, name, roles, status)
SELECT 'admin',
       'a7d1191800e840273688e8351e6d805717483cb2f0f8541a87c29a93a72aa2a9',
       '144387aa62f4b9279c883d418b60aa0b',
       'Administrator',
       'admin,editor',
       1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');
