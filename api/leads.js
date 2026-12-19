const nodemailer = require('nodemailer');

const RECIPIENT_EMAIL = process.env.RECIPIENT_EMAIL || 'cliento366@gmail.com';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { name, email, phone, service, services, startup, message, source } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({
      success: false,
      error: 'Name and email are required.'
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid email address.'
    });
  }

  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

  if (!user || !pass) {
    console.error('[Email Config Missing] EMAIL_USER or EMAIL_PASS is not set in Vercel Environment Variables.');
    return res.status(500).json({
      success: false,
      error: 'Email service is not configured on the server.'
    });
  }

  const selectedServices = Array.isArray(services) && services.length > 0
    ? services
    : (service ? [service] : []);
  const servicesText = selectedServices.length > 0 ? selectedServices.join(', ') : 'General Inquiry';
  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanPhone = phone ? phone.trim() : '';
  const cleanStartup = startup ? startup.trim() : '';
  const cleanMessage = message ? message.trim() : '';
  const cleanSource = source || 'Walkthrough Form';
  const createdAt = new Date().toISOString();

  const transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user, pass }
      })
    : nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass }
      });

  const textBody = [
    `New lead received from Clientoy (${cleanSource})`,
    `------------------------------------------`,
    `Name: ${cleanName}`,
    `Email: ${cleanEmail}`,
    cleanPhone ? `Phone: ${cleanPhone}` : null,
    cleanStartup ? `About Startup: ${cleanStartup}` : null,
    `Selected Services: ${servicesText}`,
    cleanMessage ? `Message / Goals:\n${cleanMessage}` : null,
    `Submitted At: ${createdAt}`
  ].filter(Boolean).join('\n');

  const htmlBody = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0b1412;color:#f5faf7;border:1px solid #1b2b28;border-radius:16px;">
      <h2 style="margin:0 0 16px;color:#ff7a00;">New Lead: ${escapeHtml(cleanName)}</h2>
      <p style="margin:0 0 16px;color:#9fb3ad;font-size:14px;">Source: <strong style="color:#00d9ff;">${escapeHtml(cleanSource)}</strong></p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;color:#9fb3ad;width:150px;">Name</td><td style="padding:8px 0;color:#f5faf7;"><strong>${escapeHtml(cleanName)}</strong></td></tr>
        <tr><td style="padding:8px 0;color:#9fb3ad;">Email</td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(cleanEmail)}" style="color:#00d9ff;">${escapeHtml(cleanEmail)}</a></td></tr>
        ${cleanPhone ? `<tr><td style="padding:8px 0;color:#9fb3ad;">Contact Number</td><td style="padding:8px 0;color:#f5faf7;">${escapeHtml(cleanPhone)}</td></tr>` : ''}
        ${cleanStartup ? `<tr><td style="padding:8px 0;color:#9fb3ad;">About Startup</td><td style="padding:8px 0;color:#f5faf7;">${escapeHtml(cleanStartup)}</td></tr>` : ''}
        <tr><td style="padding:8px 0;color:#9fb3ad;">Services</td><td style="padding:8px 0;color:#ffd60a;">${escapeHtml(servicesText)}</td></tr>
        ${cleanMessage ? `<tr><td style="padding:8px 0;color:#9fb3ad;vertical-align:top;">Message / Goals</td><td style="padding:8px 0;color:#f5faf7;white-space:pre-wrap;">${escapeHtml(cleanMessage)}</td></tr>` : ''}
        <tr><td style="padding:8px 0;color:#9fb3ad;">Submitted At</td><td style="padding:8px 0;color:#9fb3ad;">${escapeHtml(createdAt)}</td></tr>
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Clientoy Website" <${user}>`,
      to: RECIPIENT_EMAIL,
      replyTo: cleanEmail,
      subject: `New Clientoy Lead: ${cleanName} (${cleanSource})`,
      text: textBody,
      html: htmlBody
    });

    return res.status(201).json({
      success: true,
      emailSent: true,
      message: "Thanks! We've received your request and will be in touch shortly."
    });
  } catch (err) {
    console.error('[Email Error]', err.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to send email. Please try again later.'
    });
  }
};
