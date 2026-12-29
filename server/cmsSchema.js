export async function ensureCms(db) {
  const [[payment]]=await db.query("SELECT COLUMN_TYPE AS choices FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shop_orders' AND column_name='payment_method'");
  if(payment?.choices==="enum('cod')") await db.query("ALTER TABLE shop_orders MODIFY payment_method ENUM('cod','bank_transfer') NOT NULL DEFAULT 'cod'");
  for (const table of ['shop_products','shop_blog_posts']) {
    const [rows] = await db.execute('SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=?',[table,'details']);
    if (!rows.length) await db.query('ALTER TABLE '+table+' ADD COLUMN details JSON NULL');
  }
  await db.query(`CREATE TABLE IF NOT EXISTS cms_inquiries (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference VARCHAR(40) NOT NULL UNIQUE,
    kind ENUM('contact','home','shop') NOT NULL,
    name VARCHAR(120) NOT NULL, phone VARCHAR(32) NOT NULL, email VARCHAR(190),
    message TEXT, details JSON NOT NULL, status ENUM('new','contacted','scheduled','closed','spam') DEFAULT 'new',
    note TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX(status,id), INDEX(kind,id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await db.query(`CREATE TABLE IF NOT EXISTS cms_activity (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, actor VARCHAR(190), event VARCHAR(120) NOT NULL,
    result SMALLINT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await db.query(`CREATE TABLE IF NOT EXISTS cms_sessions (
    id CHAR(36) PRIMARY KEY, admin_id BIGINT UNSIGNED NOT NULL, expires BIGINT NOT NULL,
    INDEX(expires)
  ) ENGINE=InnoDB`);
}
