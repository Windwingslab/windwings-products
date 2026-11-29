import { hashPassword, uid } from './security.mjs';
import { getSetting, setSetting, upsertPost } from './db.mjs';
import {
  INITIAL_LEGAL_DOCS,
  INITIAL_SITE_CONTENT,
  INITIAL_TIERS,
  INITIAL_COURSE_SERIES,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_COMMUNITY_CONFIG,
  INITIAL_TOOLS,
  INITIAL_ASSETS,
  INITIAL_FULL_POSTS,
} from './seed-data.mjs';

export {
  INITIAL_LEGAL_DOCS,
  INITIAL_SITE_CONTENT,
  INITIAL_TIERS,
  INITIAL_COURSE_SERIES,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_COMMUNITY_CONFIG,
  INITIAL_TOOLS,
  INITIAL_ASSETS,
  INITIAL_FULL_POSTS,
};

export function seedIfEmpty(db, config) {
  const existingAdmin = db.prepare('SELECT id FROM admins LIMIT 1').get();
  if (!existingAdmin) {
    db.prepare('INSERT INTO admins (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)').run(
      uid('adm'),
      config.adminUsername,
      hashPassword(config.adminPassword),
      'owner',
      new Date().toISOString()
    );
  }

  if (!getSetting(db, 'site')) setSetting(db, 'site', INITIAL_SITE_CONTENT);
  if (!getSetting(db, 'membershipTiers')) setSetting(db, 'membershipTiers', INITIAL_TIERS);
  if (!getSetting(db, 'courseSeries')) setSetting(db, 'courseSeries', INITIAL_COURSE_SERIES);
  if (!getSetting(db, 'paymentConfig')) setSetting(db, 'paymentConfig', INITIAL_PAYMENT_CONFIG);
  if (!getSetting(db, 'communityConfig')) setSetting(db, 'communityConfig', INITIAL_COMMUNITY_CONFIG);
  if (!getSetting(db, 'tools')) setSetting(db, 'tools', INITIAL_TOOLS);
  if (!getSetting(db, 'assets')) setSetting(db, 'assets', INITIAL_ASSETS);
  if (!getSetting(db, 'legalDocs')) setSetting(db, 'legalDocs', INITIAL_LEGAL_DOCS);

  const postCount = db.prepare('SELECT COUNT(*) as c FROM posts').get().c;
  if (postCount === 0) {
    INITIAL_FULL_POSTS.forEach((p, idx) => upsertPost(db, p, idx));
  }
}
