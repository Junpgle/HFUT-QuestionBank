// 用户名保持大小写敏感，邮箱与注册、密码重置使用相同的不区分大小写规则。
export async function authenticateLoginIdentifier(db, identifier, password, verifyPassword) {
  if (typeof identifier !== 'string' || typeof password !== 'string' || !password) return null;
  const account = identifier.trim();
  if (!account) return null;

  const candidates = [];
  const byUsername = await db.prepare('SELECT * FROM Users WHERE username = ?').bind(account).first();
  if (byUsername) candidates.push(byUsername);

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account)) {
    const {results} = await db.prepare('SELECT * FROM Users WHERE lower(email) = lower(?) LIMIT 2').bind(account).all();
    // 历史重复邮箱不可作为唯一身份标识；未验证邮箱也不能用于登录。
    if (results.length === 1 && Number(results[0].email_verified) === 1 &&
        !candidates.some(user => user.id === results[0].id)) {
      candidates.push(results[0]);
    }
  }

  // 邮箱可能恰好是另一账号的用户名。验证所有候选密码；
  // 仅在唯一候选通过时登录，避免任意选择账号。
  const matched = [];
  for (const user of candidates) {
    if (await verifyPassword(user, password)) matched.push(user);
  }
  return matched.length === 1 ? matched[0] : null;
}
