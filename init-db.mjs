/**
 * Database initializer for MongoDB Atlas
 * Run AFTER setting MONGODB_URI in .env.local:
 *   node init-db.mjs
 */

import { createRequire } from 'module';
import { readFileSync, existsSync } from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);

// Load .env.local
const envPath = path.join(process.cwd(), '.env.local');
if (!existsSync(envPath)) {
  console.error('❌  .env.local not found');
  process.exit(1);
}
readFileSync(envPath, 'utf8').split('\n').forEach(line => {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^"(.*)"$/, '$1');
});

const uri = process.env.MONGODB_URI;
if (!uri || uri.includes('<ТВІЙ_ПАРОЛЬ>')) {
  console.error('❌  MONGODB_URI not set. Replace <ТВІЙ_ПАРОЛЬ> with your Atlas password in .env.local');
  process.exit(1);
}

console.log('Connecting to Atlas...');
console.log('URI:', uri.replace(/:([^@]+)@/, ':***@'));

const dns = require('dns');
const mongoose = require('mongoose');

// Atlas SRV doesn't resolve via system DNS on some networks — use Google DNS
dns.setServers(['8.8.8.8', '1.1.1.1']);

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log('✓  Connected to MongoDB Atlas');

  const db = mongoose.connection.db;
  const dbName = db.databaseName;
  console.log('✓  Database:', dbName);

  // ── Create / verify users collection ──────────────────────────────────
  const collections = await db.listCollections().toArray();
  const colNames = collections.map(c => c.name);

  if (!colNames.includes('users')) {
    await db.createCollection('users');
    console.log('✓  Collection "users" created');
  } else {
    console.log('✓  Collection "users" already exists');
  }

  const users = db.collection('users');

  // ── Create indexes ─────────────────────────────────────────────────────
  await users.createIndex({ email: 1 }, { unique: true, name: 'email_unique' });
  console.log('✓  Index: email (unique)');

  await users.createIndex({ emailCodeExpiresAt: 1 }, {
    expireAfterSeconds: 0,
    sparse: true,
    name: 'emailCode_ttl'
  });
  console.log('✓  Index: emailCodeExpiresAt (TTL — auto-deletes expired codes)');

  // ── Show indexes ────────────────────────────────────────────────────────
  const indexes = await users.indexes();
  console.log('\nAll indexes on "users":');
  indexes.forEach(idx => {
    console.log(' ', JSON.stringify(idx.key), idx.unique ? '(unique)' : '', idx.expireAfterSeconds !== undefined ? '(TTL)' : '');
  });

  // ── Stats ───────────────────────────────────────────────────────────────
  const stats = await users.estimatedDocumentCount();
  console.log(`\n✓  Users in DB: ${stats}`);

  console.log('\n✅  Atlas DB initialized successfully. You can now run: npm run dev\n');
} catch (e) {
  console.error('\n❌  Error:', e.message);
  if (e.message.includes('ENOTFOUND') || e.message.includes('getaddrinfo')) {
    console.error('    → DNS error. Check your internet connection.');
  } else if (e.message.includes('Authentication failed') || e.message.includes('bad auth')) {
    console.error('    → Wrong password. Check MONGODB_URI in .env.local');
  } else if (e.message.includes('IP') || e.message.includes('whitelist') || e.message.includes('not allowed')) {
    console.error('    → Your IP is not whitelisted in Atlas Network Access.');
    console.error('      Go to: Atlas → Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0)');
  }
  process.exit(1);
} finally {
  await mongoose.connection.close();
}
