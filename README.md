# QRIVO — QR Code Generator

A full-stack QR code generator starter built with React + Vite, Express, MongoDB Atlas, JWT authentication, email OTP password recovery, and Cloudinary uploads.

## Included

- URL, text, Wi-Fi, contact (vCard), email, phone, location and PDF QR content
- Image/PDF upload through Cloudinary (the QR stores the hosted URL)
- QR customization: foreground/background colors, size, error correction, center logo overlay
- PNG and SVG downloads; JPG download via canvas; printable PDF via browser print
- QR scanning using camera or uploaded QR image
- Email/password registration and login
- Forgot password with six-digit email OTP, five-minute expiry, attempt limits and resend cooldown
- Authenticated QR history: saved records remain until their creator deletes them
- Dark/light theme
- QRIVO logo asset in `assets/`

## Requirements

- Node.js 20+
- MongoDB Atlas connection string
- Cloudinary account (for image/PDF uploads)
- Gmail app password or another SMTP provider (for OTP email)

## Setup

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Fill in `MONGO_URI`, `JWT_SECRET`, Cloudinary credentials and SMTP credentials in `.env`.

### 2. Frontend

Open another terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The frontend defaults to `http://localhost:5000/api`.

## Important environment values

- `VITE_API_URL`: frontend API base URL, normally `http://localhost:5000/api`
- `CLIENT_URL`: frontend origin used for CORS, normally `http://localhost:5173`
- `QR_PUBLIC_BASE_URL`: public backend base URL used for QR links if needed. Static QR values normally encode the destination directly.

## Persistence and permanence

- QR records are stored in MongoDB and have no expiry field or TTL index.
- Each QR record is owned by its creator (`userId`); API queries and deletes enforce ownership.
- A QR record stays saved until its creator deletes it.
- For uploaded images/PDFs, the QR stores the Cloudinary URL. Keep the Cloudinary asset in place to keep that destination available. Deleting a QR record does not delete its uploaded asset.
- Static QR codes do not depend on QRIVO after download; the destination itself must remain available.

## Security notes before public deployment

- Set a long random `JWT_SECRET`.
- Use SMTP app passwords, never your normal mailbox password.
- Configure Cloudinary upload restrictions and file-size limits.
- Add HTTPS, rate limiting, CAPTCHA/abuse protection, email verification and production logging before public launch.
- OTPs are hashed in MongoDB, expire after five minutes, and are rate-limited per account.
- This starter intentionally does not include dynamic QR redirects, scan analytics, subscriptions, bulk generation or an admin panel.

## Scripts

Backend: `npm run dev`, `npm start`
Frontend: `npm run dev`, `npm run build`, `npm run preview`
