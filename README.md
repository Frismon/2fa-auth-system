# 2FA System — демонстраційний застосунок для курсової роботи

Тема курсової роботи: **«Система двофакторної автентифікації»**.

Застосунок реалізує демонстрацію двоетапної авторизації на стеку, який описаний у тексті курсової:

- React / Next.js / TypeScript
- Tailwind CSS
- React Hook Form + Zod
- Next.js API Routes / Route Handlers
- MongoDB + Mongoose
- JWT
- bcryptjs
- speakeasy для TOTP
- qrcode для QR-коду Google Authenticator
- nodemailer для email-кодів

## Основні сценарії

1. Реєстрація користувача.
2. Вхід за email і паролем.
3. Увімкнення 2FA в кабінеті.
4. Генерація QR-коду для Google Authenticator / Authy / Microsoft Authenticator.
5. Підтвердження першого TOTP-коду.
6. Повторний вхід: пароль + одноразовий 2FA-код.
7. Захищений кабінет `/dashboard`.
8. Вимкнення 2FA після підтвердження поточним TOTP-кодом.

## Запуск

```bash
npm install
cp .env.example .env.local
npm run dev
```

Після запуску відкрийте:

```text
http://localhost:3001
```

Для локального запуску потрібна MongoDB. Можна використати локальну MongoDB або MongoDB Atlas.

## Структура

```text
app/
  api/auth/*        серверні ендпоінти авторизації та 2FA
  login/            сторінка входу
  register/         сторінка реєстрації
  verify-2fa/       сторінка введення TOTP-коду
  dashboard/        захищений кабінет
components/         компоненти інтерфейсу
lib/                API-клієнт, JWT, DB, валідація
models/             Mongoose-модель користувача
```

## Примітка

Це навчальна демонстрація для курсової роботи. Для production-версії потрібно додати rate limiting, HttpOnly cookies, CSRF-захист, шифрування TOTP-секретів, журнал аудиту та обмеження кількості спроб входу.
