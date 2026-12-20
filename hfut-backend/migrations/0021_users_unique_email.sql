-- 为 Users.lower(email) 增加唯一索引。
-- 执行前务必先在生产 D1 运行以下重复排查查询，确认返回 0 行后再执行本迁移：
--   SELECT lower(email) AS normalized_email, COUNT(*) AS cnt
--   FROM Users
--   WHERE email IS NOT NULL AND trim(email) <> ''
--   GROUP BY lower(email)
--   HAVING COUNT(*) > 1;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_lower_email_unique
ON Users(lower(email))
WHERE email IS NOT NULL AND trim(email) <> '';
