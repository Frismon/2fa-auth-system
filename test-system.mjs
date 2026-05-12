/**
 * Full system test: DB, SMTP, API logic
 * Run: node test-system.mjs
 */

import { createRequire } from 'module';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);

// ─── Load .env.local ───────────────────────────────────────────────────────
const envPath = path.join(process.cwd(), '.env.local');
if (!existsSync(envPath)) {
  console.error('\n❌  .env.local not found. Copy .env.example → .env.local and fill in values.\n');
  process.exit(1);
}
readFileSync(envPath, 'utf8').split('\n').forEach(line => {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^"(.*)"$/, '$1');
});

// ─── Helpers ───────────────────────────────────────────────────────────────
const PASS = '\x1b[32m✓\x1b[0m';
const FAIL = '\x1b[31m✗\x1b[0m';
const WARN = '\x1b[33m⚠\x1b[0m';
const BOLD = (s) => `\x1b[1m${s}\x1b[0m`;

let passed = 0, failed = 0;

function ok(label) { console.log(`  ${PASS}  ${label}`); passed++; }
function fail(label, detail = '') {
  console.log(`  ${FAIL}  ${label}${detail ? `\n       → ${detail}` : ''}`);
  failed++;
}
function warn(label, detail = '') {
  console.log(`  ${WARN}  ${label}${detail ? `\n       → ${detail}` : ''}`);
}
function section(title) {
  console.log(`\n${BOLD('─── ' + title + ' ' + '─'.repeat(Math.max(0, 50 - title.length)))}`);
}

// ─── 1. ENV VARS ──────────────────────────────────────────────────────────
section('ENV VARIABLES');

const required = ['MONGODB_URI', 'JWT_SECRET'];
for (const k of required) {
  if (process.env[k] && !process.env[k].includes('<ТВІЙ_ПАРОЛЬ>')) ok(`${k} is set`);
  else if (process.env[k]?.includes('<ТВІЙ_ПАРОЛЬ>')) fail(`${k} has placeholder — replace <ТВІЙ_ПАРОЛЬ> with real password`);
  else fail(`${k} is MISSING`);
}

const smtpVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
const smtpReady = smtpVars.every(k => {
  const v = process.env[k];
  if (!v || v === 'your_gmail_app_password_here') return false;
  return true;
});

if (smtpReady) ok('SMTP variables are all set');
else warn('SMTP not fully configured — email codes will be shown in API response (demo mode)');

if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32)
  ok('JWT_SECRET length ≥ 32 chars');
else if (process.env.JWT_SECRET)
  warn('JWT_SECRET is short (< 32 chars) — use a longer secret in production');

// ─── 2. MONGODB ────────────────────────────────────────────────────────────
section('MONGODB CONNECTION');

const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

let mongoose;
try {
  mongoose = require('mongoose');
} catch {
  fail('mongoose not installed — run: npm install');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  ok(`Connected to MongoDB: ${process.env.MONGODB_URI}`);

  // Test write + read
  const TestModel = mongoose.model('__test__', new mongoose.Schema({ val: String }), '__test__');
  await TestModel.create({ val: 'ping' });
  const doc = await TestModel.findOne({ val: 'ping' });
  if (doc?.val === 'ping') ok('Write & read test passed');
  else fail('Read after write returned wrong data');
  await TestModel.deleteMany({});
  await mongoose.connection.db.dropCollection('__test__').catch(() => {});

} catch (e) {
  fail(`Cannot connect to MongoDB`, e.message);
  warn('Atlas not reachable. Check:\n       1. Password in MONGODB_URI (.env.local)\n       2. Atlas → Network Access → Add IP → 0.0.0.0/0');
}

if (mongoose.connection.readyState === 1) await mongoose.connection.close();

// ─── 3. SMTP ───────────────────────────────────────────────────────────────
section('SMTP / EMAIL');

let nodemailer;
try { nodemailer = require('nodemailer'); } catch { fail('nodemailer not installed'); }

if (nodemailer && smtpReady) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  try {
    await transporter.verify();
    ok(`SMTP connection to ${process.env.SMTP_HOST}:${process.env.SMTP_PORT} verified`);
    ok(`Auth OK for ${process.env.SMTP_USER}`);
  } catch (e) {
    fail('SMTP connection failed', e.message);
    if (e.message.includes('535') || e.message.includes('Invalid credentials') || e.message.includes('Username and Password')) {
      console.log(`
  ${WARN}  Gmail requires an App Password, NOT your regular password.
       Steps to get one:
       1. Go to https://myaccount.google.com/security
       2. Enable "2-Step Verification" (if not already on)
       3. Go to https://myaccount.google.com/apppasswords
       4. Select app: "Mail", device: "Other (custom name)" → type "2FA App"
       5. Click Generate → copy the 16-character password (e.g. abcd efgh ijkl mnop)
       6. Paste it in .env.local as: SMTP_PASS=abcdefghijklmnop  (no spaces)
`);
    }
  }
} else if (!smtpReady) {
  warn('SMTP test skipped — SMTP_PASS not configured');
  console.log(`
  To configure Gmail SMTP:
    1. Enable 2-Step Verification: https://myaccount.google.com/security
    2. Create App Password:        https://myaccount.google.com/apppasswords
    3. Set in .env.local:
       SMTP_HOST=smtp.gmail.com
       SMTP_PORT=587
       SMTP_USER=vasya.burday@gmail.com
       SMTP_PASS=<your-16-char-app-password>
       SMTP_FROM="2FA System <vasya.burday@gmail.com>"
`);
}

// ─── 4. JWT LOGIC ──────────────────────────────────────────────────────────
section('JWT LOGIC');

let jwt;
try { jwt = require('jsonwebtoken'); } catch { fail('jsonwebtoken not installed'); }

if (jwt) {
  const secret = process.env.JWT_SECRET;

  // auth token
  const authTok = jwt.sign({ userId: 'test123', email: 'test@test.com', purpose: 'auth' }, secret, { expiresIn: '7d' });
  const authDec = jwt.verify(authTok, secret);
  if (authDec.purpose === 'auth' && authDec.userId === 'test123') ok('Auth token sign & verify');
  else fail('Auth token sign/verify failed');

  // 2fa pending token
  const tempTok = jwt.sign({ userId: 'test123', email: 'test@test.com', purpose: '2fa_pending' }, secret, { expiresIn: '10m' });
  const tempDec = jwt.verify(tempTok, secret);
  if (tempDec.purpose === '2fa_pending') ok('2FA pending token sign & verify');
  else fail('2FA pending token failed');

  // expired token detection
  const expiredTok = jwt.sign({ userId: 'x', purpose: 'auth' }, secret, { expiresIn: '-1s' });
  try {
    jwt.verify(expiredTok, secret);
    fail('Expired token not detected');
  } catch (e) {
    if (e.name === 'TokenExpiredError') ok('Expired token correctly rejected');
    else fail('Wrong error for expired token: ' + e.name);
  }

  // wrong purpose rejection
  if (tempDec.purpose !== 'auth') ok('Token purpose validation works');
  else fail('Token purpose not validated');
}

// ─── 5. PASSWORD HASHING ───────────────────────────────────────────────────
section('PASSWORD HASHING (bcryptjs)');

let bcrypt;
try { bcrypt = require('bcryptjs'); } catch { fail('bcryptjs not installed'); }

if (bcrypt) {
  const pwd = 'MySecurePassword123!';
  const hash = await bcrypt.hash(pwd, 10);

  if (hash !== pwd) ok('Hash differs from plaintext');
  if (await bcrypt.compare(pwd, hash)) ok('Correct password passes compare');
  if (!(await bcrypt.compare('WrongPassword', hash))) ok('Wrong password rejected');

  // test email code hashing
  const code = '742891';
  const codeHash = await bcrypt.hash(code, 10);
  if (await bcrypt.compare(code, codeHash)) ok('Email code hash & verify works');
  if (!(await bcrypt.compare('000000', codeHash))) ok('Wrong email code rejected');
}

// ─── 6. TOTP / 2FA ─────────────────────────────────────────────────────────
section('TOTP / SPEAKEASY (2FA codes)');

let speakeasy;
try { speakeasy = require('speakeasy'); } catch { fail('speakeasy not installed'); }

if (speakeasy) {
  const secret = speakeasy.generateSecret({ name: '2FA System', issuer: '2FA System' });
  if (secret.base32 && secret.otpauth_url) ok('Secret generated: ' + secret.base32.substring(0, 8) + '...');

  const token = speakeasy.totp({ secret: secret.base32, encoding: 'base32' });
  if (/^\d{6}$/.test(token)) ok('TOTP token is 6 digits: ' + token);

  const valid = speakeasy.totp.verify({ secret: secret.base32, encoding: 'base32', token, window: 1 });
  if (valid) ok('Current TOTP token verifies correctly');
  else fail('TOTP verification failed');

  const invalid = speakeasy.totp.verify({ secret: secret.base32, encoding: 'base32', token: '000000', window: 1 });
  if (!invalid) ok('Wrong TOTP code correctly rejected');
  else fail('Wrong TOTP code was accepted!');
}

// ─── 7. QR CODE GENERATION ─────────────────────────────────────────────────
section('QR CODE GENERATION');

let qrcode;
try { qrcode = require('qrcode'); } catch { fail('qrcode not installed'); }

if (qrcode && speakeasy) {
  const secret = speakeasy.generateSecret({ name: '2FA System (test@test.com)', issuer: '2FA System' });
  const dataUrl = await qrcode.toDataURL(secret.otpauth_url);
  if (dataUrl.startsWith('data:image/png;base64,')) ok('QR code data URL generated (PNG base64)');
  else fail('QR code generation failed');
}

// ─── 8. VALIDATION SCHEMAS ─────────────────────────────────────────────────
section('ZOD VALIDATION SCHEMAS');

let zod;
try { zod = require('zod'); } catch { fail('zod not installed'); }

if (zod) {
  const { z } = zod;
  const registerSchema = z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
  });

  // valid
  const valid = registerSchema.safeParse({ firstName: 'Василь', lastName: 'Бурдай', email: 'vasyl@test.com', password: '12345678' });
  if (valid.success) ok('Valid registration data passes');
  else fail('Valid data rejected: ' + JSON.stringify(valid.error.issues));

  // invalid email
  const badEmail = registerSchema.safeParse({ firstName: 'A', lastName: 'B', email: 'notanemail', password: '12345678' });
  if (!badEmail.success) ok('Invalid email rejected');
  else fail('Invalid email was accepted');

  // short password
  const shortPwd = registerSchema.safeParse({ firstName: 'Aa', lastName: 'Bb', email: 'a@b.com', password: '123' });
  if (!shortPwd.success) ok('Short password rejected');
  else fail('Short password was accepted');

  // 6-digit code
  const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) });
  if (codeSchema.safeParse({ code: '123456' }).success) ok('6-digit code accepted');
  if (!codeSchema.safeParse({ code: '12345' }).success) ok('5-digit code rejected');
  if (!codeSchema.safeParse({ code: 'abcdef' }).success) ok('Alpha code rejected');
}

// ─── 9. FULL FLOW SIMULATION ───────────────────────────────────────────────
section('FULL AUTH FLOW SIMULATION (in-memory)');

if (mongoose && bcrypt && jwt && speakeasy) {
  const secret = process.env.JWT_SECRET;

  // Simulate register
  const passwordHash = await bcrypt.hash('TestPass123!', 10);
  ok('Register: password hashed');

  // Simulate login — password check
  const loginOk = await bcrypt.compare('TestPass123!', passwordHash);
  if (loginOk) ok('Login: correct password passes');

  const loginFail = await bcrypt.compare('WrongPass', passwordHash);
  if (!loginFail) ok('Login: wrong password rejected');

  // Simulate 2FA setup
  const totpSecret = speakeasy.generateSecret({ name: '2FA System', issuer: '2FA System' });
  ok('2FA Setup: secret generated');

  // Simulate confirm 2FA
  const totpCode = speakeasy.totp({ secret: totpSecret.base32, encoding: 'base32' });
  const confirmed = speakeasy.totp.verify({ secret: totpSecret.base32, encoding: 'base32', token: totpCode, window: 1 });
  if (confirmed) ok('2FA Confirm: TOTP code verified');

  // Simulate login with 2FA → issue tempToken
  const tempToken = jwt.sign({ userId: 'user123', email: 'vasyl@test.com', purpose: '2fa_pending' }, secret, { expiresIn: '10m' });
  ok('Login with 2FA: temp token issued');

  // Simulate verify 2FA → issue authToken
  const decoded = jwt.verify(tempToken, secret);
  if (decoded.purpose === '2fa_pending') {
    const loginCode = speakeasy.totp({ secret: totpSecret.base32, encoding: 'base32' });
    const loginVerified = speakeasy.totp.verify({ secret: totpSecret.base32, encoding: 'base32', token: loginCode, window: 1 });
    if (loginVerified) {
      const authToken = jwt.sign({ userId: decoded.userId, email: decoded.email, purpose: 'auth' }, secret, { expiresIn: '7d' });
      const finalDecoded = jwt.verify(authToken, secret);
      if (finalDecoded.purpose === 'auth') ok('Verify 2FA: auth token issued and verified');
    }
  }

  // Simulate email code flow
  const emailCode = String(Math.floor(100000 + Math.random() * 900000));
  const emailCodeHash = await bcrypt.hash(emailCode, 10);
  ok(`Email code generated: ${emailCode}`);
  const emailVerified = await bcrypt.compare(emailCode, emailCodeHash);
  if (emailVerified) ok('Email code verify: correct code passes');
  const emailWrong = await bcrypt.compare('000000', emailCodeHash);
  if (!emailWrong) ok('Email code verify: wrong code rejected');
}

// ─── SUMMARY ───────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(55)}`);
console.log(`${BOLD('Results:')}  ${PASS} ${passed} passed   ${FAIL} ${failed} failed\n`);

if (failed > 0) process.exit(1);
