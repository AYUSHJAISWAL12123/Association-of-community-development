# Deployment Guide — ACD NGO Website

This guide walks you through deploying the ACD website on **Render** using a free **MongoDB Atlas** cluster.

---

## 1. Setup MongoDB Atlas
1. Create an account at [mongodb.com/atlas](https://www.mongodb.com/cloud/atlas/register).
2. Create a **New Cluster** (the free M0 tier is sufficient).
3. Under **Database Access**, create a new database user (e.g., `acd_admin`) and generate a secure password. Save this password.
4. Under **Network Access**, click **Add IP Address** and choose **Allow Access from Anywhere** (`0.0.0.0/0`).
5. Go to **Clusters** → **Connect** → **Drivers**.
6. Copy the connection string. It will look like this:
   `mongodb+srv://acd_admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
7. Replace `<password>` with the password you generated in Step 3.

---

## 2. Setup Render
1. Create an account at [render.com](https://render.com).
2. Connect your GitHub/GitLab account and give Render access to your repository.
3. Click **New +** and select **Web Service**.
4. Select your repository from the list.

---

## 3. Configure the Web Service
Fill in the configuration details:

- **Name**: `acd-ngo-website`
- **Environment**: `Node`
- **Region**: Select the region closest to your primary audience (e.g., Singapore or Frankfurt).
- **Branch**: `main` (or whichever branch you deploy from)
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Plan**: Free (or upgrade if needed)

---

## 4. Environment Variables
Scroll down to the **Environment Variables** section and click **Add Environment Variable**. Add all of the following:

| Key | Value | Description |
|---|---|---|
| `PORT` | `3000` | Leave as 3000, Render will map it automatically. |
| `MONGODB_URI` | `mongodb+srv://...` | The connection string you copied from MongoDB Atlas. |
| `SESSION_SECRET` | *(Generate a random string)* | Random string for secure session cookies. |
| `ADMIN_PASSWORD` | *(Your chosen password)* | The password to access the `/admin` dashboard. |
| `EMAIL_USER` | `youremail@gmail.com` | The Gmail address used to send emails. |
| `EMAIL_PASS` | `xxxx xxxx xxxx xxxx` | Your 16-character Gmail App Password. |
| `ADMIN_EMAIL` | `youremail@gmail.com` | Where you want notifications to be sent. |
| `SITE_URL` | `https://your-render-app-url.onrender.com` | The public URL of your deployed site. |

*(Optional Razorpay Variables)*
| Key | Value | Description |
|---|---|---|
| `RAZORPAY_KEY_ID` | `rzp_live_...` | Your Razorpay API Key ID. |
| `RAZORPAY_KEY_SECRET` | `...` | Your Razorpay API Secret. |

---

## 5. Deploy!
Click **Create Web Service**. 

Render will automatically fetch your code, run `npm install`, and start your server using `node server.js`. Once the logs say `Server running`, your site is live!

### Post-Deployment Checklist
- [ ] Visit your site URL and verify the homepage loads.
- [ ] Submit a test volunteer application to ensure MongoDB is working.
- [ ] Check your email to verify Nodemailer is sending confirmations.
- [ ] Go to `/admin`, log in, and ensure the dashboard loads correctly.
