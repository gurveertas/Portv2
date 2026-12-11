import nodemailer from "nodemailer";

type SessionRequestEmail = {
  name: string;
  email: string;
  topic: string;
  availability: string;
  note: string;
};

function escapeHtml(value: string) {
  const replacements: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => replacements[character]);
}

function createTransport() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_USER_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function emailFrame(preheader: string, content: string) {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:0;background:#f3f3f1;color:#191919;font-family:Arial,Helvetica,sans-serif">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f3f1;padding:32px 12px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e4e4e0;border-radius:16px;overflow:hidden">
          <tr><td style="padding:22px 28px;background:#171717;color:#fff">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
              <td style="font-size:15px;font-weight:700;letter-spacing:.02em">Gurveer Singh</td>
              <td align="right" style="font-size:19px;font-weight:700;color:#f2f2ef">力</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:34px 28px 30px">${content}</td></tr>
          <tr><td style="padding:18px 28px;border-top:1px solid #ecece8;color:#777;font-size:12px;line-height:1.5">Sent from Gurveer’s portfolio · One-on-one sessions</td></tr>
        </table>
        <p style="margin:16px 0 0;color:#888;font-size:11px;line-height:1.5">Automated update from Gurveer’s portfolio.</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

function detailRow(label: string, value: string) {
  return `<tr>
    <td valign="top" style="width:126px;padding:12px 12px 12px 0;border-bottom:1px solid #e9e9e5;color:#777;font-size:13px;line-height:1.5">${label}</td>
    <td valign="top" style="padding:12px 0;border-bottom:1px solid #e9e9e5;color:#222;font-size:14px;line-height:1.6;overflow-wrap:anywhere">${value}</td>
  </tr>`;
}

export async function sendSessionRequestEmails(request: SessionRequestEmail) {
  const transport = createTransport();
  const user = process.env.SMTP_USER;
  if (!transport || !user) {
    console.warn("Session request email notifications are not configured.");
    return false;
  }

  const fromName = process.env.SMTP_FROM_NAME || "Gurveer's Portfolio";
  const from = { name: fromName, address: user };
  const safe = {
    name: escapeHtml(request.name),
    email: escapeHtml(request.email),
    topic: escapeHtml(request.topic),
    availability: escapeHtml(request.availability),
    note: escapeHtml(request.note || "No additional note provided."),
  };

  try {
    const results = await Promise.allSettled([
      transport.sendMail({
        from,
        to: user,
        replyTo: request.email,
        subject: `New session request from ${request.name}`,
        text: [
          `New one-on-one session request from ${request.name}`,
          `Email: ${request.email}`,
          `Topic: ${request.topic}`,
          `Availability: ${request.availability}`,
          `Note: ${request.note || "No additional note provided."}`,
        ].join("\n\n"),
        html: emailFrame(
          `${request.name} sent a one-on-one session request.`,
          `<p style="margin:0 0 8px;color:#777;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">New request</p>
          <h1 style="margin:0 0 12px;font-size:30px;line-height:1.15;letter-spacing:-.04em;color:#171717">A new conversation starts here.</h1>
          <p style="margin:0 0 26px;color:#666;font-size:15px;line-height:1.7"><strong style="color:#222">${safe.name}</strong> would like to book a one-on-one session.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #e9e9e5">
            ${detailRow("Name", safe.name)}
            ${detailRow("Email", `<a href="mailto:${safe.email}" style="color:#171717;text-decoration:underline">${safe.email}</a>`)}
            ${detailRow("Topic", safe.topic)}
            ${detailRow("Availability", safe.availability)}
            ${detailRow("Note", `<span style="white-space:pre-wrap">${safe.note}</span>`)}
          </table>
          <p style="margin:24px 0 0"><a href="mailto:${safe.email}?subject=${encodeURIComponent("One-on-one session")}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#171717;color:#fff;font-size:14px;font-weight:700;text-decoration:none">Reply to ${safe.name}</a></p>`,
        ),
      }),
      transport.sendMail({
        from,
        to: request.email,
        subject: "I received your session request",
        text: `Hi ${request.name},\n\nThanks for reaching out about a one-on-one session. I received your request and will reply to this email to confirm a time.\n\nYour topic: ${request.topic}\nYour availability: ${request.availability}\n\n— Gurveer`,
        html: emailFrame(
          "Your one-on-one session request has been received.",
          `<p style="margin:0 0 8px;color:#777;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Request received</p>
          <h1 style="margin:0 0 16px;font-size:30px;line-height:1.15;letter-spacing:-.04em;color:#171717">Thanks for reaching out, ${safe.name}.</h1>
          <p style="margin:0 0 26px;color:#666;font-size:15px;line-height:1.7">Your session request is in. I’ll review your availability and reply to this email to confirm a time.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #e9e9e5">
            ${detailRow("Topic", safe.topic)}
            ${detailRow("Availability", safe.availability)}
          </table>
          <p style="margin:24px 0 0;padding:14px 16px;border-left:3px solid #171717;background:#f5f5f2;color:#555;font-size:13px;line-height:1.6">This is a request, not a confirmed calendar booking. We’ll agree on a time by email.</p>
          <p style="margin:24px 0 0;color:#555;font-size:14px;line-height:1.7">Talk soon,<br><strong style="color:#171717">Gurveer</strong></p>`,
        ),
      }),
    ]);

    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length) {
      console.error(`Session request email delivery failed for ${failed.length} recipient(s).`);
    }
    return failed.length === 0;
  } finally {
    transport.close();
  }
}
