const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'leads.json');
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
const RECIPIENT_EMAIL = process.env.RECIPIENT_EMAIL || 'cliento366@gmail.com';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure data file exists
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
}

function readLeads() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) || [];
  } catch (err) {
    console.error('Error reading leads:', err);
    return [];
  }
}

function writeLeads(leads) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(leads, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing leads:', err);
    return false;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createTransporter() {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;
  if (!user || !pass) {
    return null;
  }

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass }
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass }
  });
}

async function sendLeadEmail(lead) {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('[Email Skipped] Set EMAIL_USER and EMAIL_PASS in server/.env to enable email delivery to ' + RECIPIENT_EMAIL);
    return { sent: false, reason: 'not_configured' };
  }

  const fromUser = process.env.EMAIL_USER || process.env.SMTP_USER;
  const servicesText = lead.services && lead.services.length > 0 ? lead.services.join(', ') : lead.service;

  const textBody = [
    `New lead received from Clientoy (${lead.source})`,
    `------------------------------------------`,
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    lead.phone ? `Phone: ${lead.phone}` : null,
    lead.startup ? `About Startup: ${lead.startup}` : null,
    `Selected Services: ${servicesText}`,
    lead.message ? `Message / Goals:\n${lead.message}` : null,
    `Submitted At: ${lead.createdAt}`
  ].filter(Boolean).join('\n');

  const htmlBody = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0b1412;color:#f5faf7;border:1px solid #1b2b28;border-radius:16px;">
      <h2 style="margin:0 0 16px;color:#ff7a00;">New Lead: ${escapeHtml(lead.name)}</h2>
      <p style="margin:0 0 16px;color:#9fb3ad;font-size:14px;">Source: <strong style="color:#00d9ff;">${escapeHtml(lead.source)}</strong></p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;color:#9fb3ad;width:150px;">Name</td><td style="padding:8px 0;color:#f5faf7;"><strong>${escapeHtml(lead.name)}</strong></td></tr>
        <tr><td style="padding:8px 0;color:#9fb3ad;">Email</td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(lead.email)}" style="color:#00d9ff;">${escapeHtml(lead.email)}</a></td></tr>
        ${lead.phone ? `<tr><td style="padding:8px 0;color:#9fb3ad;">Contact Number</td><td style="padding:8px 0;color:#f5faf7;">${escapeHtml(lead.phone)}</td></tr>` : ''}
        ${lead.startup ? `<tr><td style="padding:8px 0;color:#9fb3ad;">About Startup</td><td style="padding:8px 0;color:#f5faf7;">${escapeHtml(lead.startup)}</td></tr>` : ''}
        <tr><td style="padding:8px 0;color:#9fb3ad;">Services</td><td style="padding:8px 0;color:#ffd60a;">${escapeHtml(servicesText)}</td></tr>
        ${lead.message ? `<tr><td style="padding:8px 0;color:#9fb3ad;vertical-align:top;">Message / Goals</td><td style="padding:8px 0;color:#f5faf7;white-space:pre-wrap;">${escapeHtml(lead.message)}</td></tr>` : ''}
        <tr><td style="padding:8px 0;color:#9fb3ad;">Submitted At</td><td style="padding:8px 0;color:#9fb3ad;">${escapeHtml(lead.createdAt)}</td></tr>
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Clientoy Website" <${fromUser}>`,
      to: RECIPIENT_EMAIL,
      replyTo: lead.email,
      subject: `New Clientoy Lead: ${lead.name} (${lead.source})`,
      text: textBody,
      html: htmlBody
    });
    console.log(`[Email Sent] Lead notification sent to ${RECIPIENT_EMAIL} for ${lead.name}`);
    return { sent: true };
  } catch (err) {
    console.error('[Email Error] Failed to send email:', err.message);
    return { sent: false, reason: err.message };
  }
}

// ---- API Routes ----

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    backend: 'Node.js Express'
  });
});

// Get leads
app.get('/api/leads', (req, res) => {
  const leads = readLeads();
  res.json({
    success: true,
    count: leads.length,
    leads: leads.slice().reverse()
  });
});

// Submit lead / contact form
app.post('/api/leads', async (req, res) => {
  const { name, email, phone, service, services, startup, message, source } = req.body;

  if (!name || !email) {
    return res.status(400).json({
      success: false,
      error: 'Name and email are required.'
    });
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid email address.'
    });
  }

  const leads = readLeads();
  const newLead = {
    id: 'lead_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    name: name.trim(),
    email: email.trim(),
    phone: phone ? phone.trim() : '',
    startup: startup ? startup.trim() : '',
    services: Array.isArray(services) && services.length > 0 ? services : (service ? [service] : []),
    service: Array.isArray(services) && services.length > 0 ? services.join(', ') : (service || 'General Inquiry'),
    message: message ? message.trim() : '',
    source: source || 'Walkthrough Form',
    createdAt: new Date().toISOString()
  };

  leads.push(newLead);
  writeLeads(leads);

  console.log(`[Lead Received] ${newLead.name} (${newLead.email}) - Service: ${newLead.service}`);

  const emailResult = await sendLeadEmail(newLead);

  return res.status(201).json({
    success: true,
    emailSent: emailResult.sent,
    message: "Thanks! We've received your request and will be in touch shortly.",
    lead: newLead
  });
});

// Alias for /api/contact
app.post('/api/contact', (req, res) => {
  req.url = '/api/leads';
  app.handle(req, res);
});

// Serve frontend assets
if (fs.existsSync(CLIENT_DIST)) {
  console.log('Serving built React frontend from:', CLIENT_DIST);
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res) => {
    if (req.url.startsWith('/api')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  console.warn('[Warning] React build not found in client/dist. Run "npm run build" to compile frontend.');
  app.get('*', (req, res) => {
    if (req.url.startsWith('/api')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.status(503).send('React frontend not built. Please run: npm run build');
  });
}

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});

