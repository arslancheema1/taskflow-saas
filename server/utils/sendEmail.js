const nodemailer = require('nodemailer');
const logger = require('../config/logger');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const templates = {
  welcome: ({ name, verifyUrl }) => ({
    subject: 'Welcome to TaskFlow — Verify your email',
    html: `
      <h2>Welcome to TaskFlow, ${name}!</h2>
      <p>Please verify your email address to get started.</p>
      <a href="${verifyUrl}" style="background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Verify Email
      </a>
      <p>Link expires in 24 hours.</p>
    `,
  }),
  resetPassword: ({ name, resetUrl, expireMinutes }) => ({
    html: `
      <h2>Password Reset Request</h2>
      <p>Hi ${name}, you requested a password reset for your TaskFlow account.</p>
      <a href="${resetUrl}" style="background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Reset Password
      </a>
      <p>This link expires in ${expireMinutes} minutes. If you didn't request this, ignore this email.</p>
    `,
  }),
  invite: ({ inviterName, inviteUrl, role }) => ({
    html: `
      <h2>You've been invited to TaskFlow!</h2>
      <p>${inviterName} has invited you to join their workspace as a <strong>${role}</strong>.</p>
      <a href="${inviteUrl}" style="background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Accept Invitation
      </a>
    `,
  }),
};

const sendEmail = async ({ to, subject, template, data }) => {
  try {
    const templateFn = templates[template];
    const { html, subject: tSubject } = templateFn ? templateFn(data) : { html: '', subject };

    await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to,
      subject: tSubject || subject,
      html,
    });

    logger.info(`Email sent to ${to} [${template}]`);
  } catch (error) {
    logger.error(`Email failed to ${to}: ${error.message}`);
    throw error;
  }
};

module.exports = sendEmail;
