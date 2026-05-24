# ACD Volunteer Registration System — Setup Guide

## 📁 Final Folder Structure

```
acd-volunteer-system/
│
├── server.js                    ← Entry point, run this
├── package.json                 ← Dependencies
├── .env                         ← Your secret config (never commit this!)
│
├── routes/
│   ├── volunteerRoutes.js       ← POST /volunteer/register
│   └── adminRoutes.js           ← GET/POST /admin routes
│
├── models/
│   └── Volunteer.js             ← MongoDB schema
│
├── controllers/
│   ├── volunteerController.js   ← Registration logic + email
│   └── adminController.js       ← Dashboard logic
│
├── views/
│   └── admin/
│       ├── login.ejs            ← Admin login page
│       └── dashboard.ejs        ← Volunteer management table
│
└── public/                      ← Static files (served to browser)
    ├── index.html               ← Your homepage (with modal)
    ├── css/
    │   ├── index.css            ← Your existing homepage CSS
    │   └── volunteer-modal.css  ← New modal CSS
    ├── js/
    │   └── volunteer-modal.js   ← New modal JavaScript
    └── uploads/                 ← Uploaded volunteer photos (auto-created)
```

---

## 🚀 Step-by-Step Setup

### Step 1 — Install Node.js & MongoDB
- **Node.js**: Download from https://nodejs.org (LTS version)
- **MongoDB**: Download from https://www.mongodb.com/try/download/community
  - After installing, start MongoDB: `mongod` (or it runs as a service automatically)

### Step 2 — Copy your existing files
Copy your existing `index.css` and `images/` folder into the `public/` directory:
```
public/
  css/index.css         ← paste your existing CSS here
  images/               ← paste your images folder here
```

### Step 3 — Install npm packages
Open a terminal in the project folder and run:
```bash
npm install
```
This installs: express, mongoose, multer, nodemailer, express-validator, ejs, dotenv, cookie-parser

### Step 4 — Configure your .env file
Open `.env` and fill in:
```
MONGODB_URI=mongodb://localhost:27017/acd_volunteers
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-16-character-app-password
ADMIN_EMAIL=your-gmail@gmail.com
SITE_URL=http://localhost:3000
ADMIN_PASSWORD=choose-a-strong-password
PORT=3000
```

`ADMIN_EMAIL` is where **new volunteer application alerts** are sent (defaults to `EMAIL_USER` if omitted).

**How to get Gmail App Password:**
1. Go to your Google Account → Security
2. Enable 2-Step Verification (if not already)
3. Go to Security → App passwords
4. Select "Mail" and your device
5. Copy the 16-character password into EMAIL_PASS

### Step 5 — Create the uploads directory
```bash
mkdir -p public/uploads
```

### Step 6 — Start the server
```bash
# For development (auto-restarts on changes):
npm run dev

# For production:
npm start
```

### Step 7 — Open in browser
- **Website**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin
  - Password: whatever you set in ADMIN_PASSWORD 

---

## 🔗 How the Volunteer Button is Connected

In `public/index.html`, the button uses `data-volunteer-open` attribute:
```html
<button class="btn-outline" data-volunteer-open>Become a Volunteer</button>
```

The JavaScript in `public/js/volunteer-modal.js` automatically finds all elements with this attribute and opens the modal when clicked:
```js
const openBtns = document.querySelectorAll('[data-volunteer-open]');
openBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modal.classList.add('open');
  });
});
```

You can add `data-volunteer-open` to ANY button or link to open the modal.

---

## 📡 API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET  | / | Homepage |
| POST | /volunteer/register | Submit volunteer form |
| GET  | /admin | Admin login page |
| POST | /admin/login | Admin authentication |
| GET  | /admin/dashboard | Volunteer management table |
| PATCH| /admin/volunteer/:id/status | Update status |
| DELETE| /admin/volunteer/:id | Delete volunteer |
| GET  | /admin/logout | Logout |

---

## 🛡️ Security Features Implemented

1. **express-validator** — Server-side input validation & sanitization
2. **multer fileFilter** — Only image files accepted (jpg/png/webp)
3. **multer limits** — Max 3 MB file size enforced server-side
4. **Duplicate email check** — Prevents re-registration with same email
5. **httpOnly cookies** — Admin auth cookie not accessible from JavaScript
6. **Input trim & normalize** — All text fields sanitized before DB save
7. **mongoose schema validation** — Second layer of validation at DB level

---

## 🧪 Testing the System

1. Click "Become a Volunteer" on the homepage
2. Fill in the form (try submitting empty to test validation)
3. Submit a valid application
4. Check your email for the confirmation
5. Go to http://localhost:3000/admin
6. Login with your admin password
7. See the volunteer in the dashboard
8. Try Approve / Reject / Delete actions

---

## 🐛 Common Issues & Fixes

**"Cannot connect to MongoDB"**
→ Make sure MongoDB is running: `mongod` or check Windows Services

**"Email not sending" / no email to you or applicant**
→ Create a `.env` file (copy from `.env.example`) in the project root — the server will not send mail without it
→ Use a **Gmail App Password** in `EMAIL_PASS`, not your normal Gmail password
→ Set `ADMIN_EMAIL` to the inbox where you want volunteer form alerts
→ Restart the server after changing `.env` — on start you should see `✅ Email ready` in the terminal (if you see `❌ Email connection failed`, fix credentials)
→ Volunteer data is always saved to MongoDB and visible at `/admin` even when email fails

**"Cannot find module"**
→ Run `npm install` again in the project folder

**Photos not showing in admin**
→ Make sure `public/uploads/` folder exists

**Admin panel says "Not authorized"**
→ Clear browser cookies and log in again
