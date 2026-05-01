const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendInviteEmail = async ({ to, workspaceName, inviterName, token }) => {
  const link = `${process.env.CLIENT_URL}/invite/${token}`;
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: `${inviterName} invited you to ${workspaceName} on Team Task Manager`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
        <h2 style="color:#6366f1">You're invited!</h2>
        <p><strong>${inviterName}</strong> has invited you to join <strong>${workspaceName}</strong> on Team Task Manager.</p>
        <a href="${link}" style="display:inline-block;padding:12px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0">Accept Invitation</a>
        <p style="color:#888;font-size:13px">This link expires in 7 days. If you didn't expect this, ignore this email.</p>
      </div>
    `,
  });
};

const sendDeadlineEmail = async ({ to, userName, taskTitle, projectName, dueDate }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: `⏰ Task overdue: ${taskTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
        <h2 style="color:#ef4444">Task Overdue</h2>
        <p>Hi ${userName}, the following task is past its due date:</p>
        <div style="background:#fef2f2;padding:16px;border-radius:8px;margin:16px 0">
          <strong>${taskTitle}</strong><br/>
          <span style="color:#888">Project: ${projectName}</span><br/>
          <span style="color:#ef4444">Due: ${new Date(dueDate).toLocaleDateString()}</span>
        </div>
        <a href="${process.env.CLIENT_URL}" style="display:inline-block;padding:12px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none">View Task</a>
      </div>
    `,
  });
};

const sendAssignmentEmail = async ({ to, userName, taskTitle, projectName, assignerName }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: `📋 New task assigned: ${taskTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
        <h2 style="color:#6366f1">New Task Assigned</h2>
        <p>Hi ${userName}, <strong>${assignerName}</strong> assigned you a new task:</p>
        <div style="background:#f0f9ff;padding:16px;border-radius:8px;margin:16px 0">
          <strong>${taskTitle}</strong><br/>
          <span style="color:#888">Project: ${projectName}</span>
        </div>
        <a href="${process.env.CLIENT_URL}" style="display:inline-block;padding:12px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none">View Task</a>
      </div>
    `,
  });
};

module.exports = { sendInviteEmail, sendDeadlineEmail, sendAssignmentEmail };
