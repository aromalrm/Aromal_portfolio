import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Invalid email address").max(254),
  subject: z
    .string()
    .trim()
    .min(5, "Subject must be at least 5 characters")
    .max(200),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(5000),
  // Honeypot: hidden from people, filled in by naive bots.
  website: z.string().optional(),
});

const OWNER_EMAIL = process.env.CONTACT_TO_EMAIL || "aaromalrm@gmail.com";

/** Escape text before it goes into the HTML email. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Keep header values on one line. */
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/**
 * First name for the auto-reply greeting. Anything that isn't a plain name
 * (links, markup, digits) falls back to "there", so the auto-reply can't be
 * used to deliver attacker-written text to a third party.
 */
function safeFirstName(name: string): string {
  const first = name.split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'.-]{1,40}$/u.test(first) ? first : "there";
}

function clientIp(request: Request): string {
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const allowed = await rateLimit(`contact:${clientIp(request)}`, {
      max: 5,
      windowSeconds: 60 * 60,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    const result = contactSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid form data", details: result.error.flatten() },
        { status: 400 },
      );
    }

    const { name, email, subject, message, website } = result.data;

    // Bot filled the honeypot: pretend it worked, send nothing.
    if (website) {
      return NextResponse.json({ success: true, message: "Message sent!" });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const sentAt = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    const safe = {
      name: escapeHtml(name),
      email: escapeHtml(email),
      subject: escapeHtml(subject),
      message: escapeHtml(message),
    };

    // Email to owner — every user-supplied value is escaped.
    await transporter.sendMail({
      from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
      to: OWNER_EMAIL,
      replyTo: { name: singleLine(name), address: email },
      subject: `[Portfolio] ${singleLine(subject)}`,
      text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}\n\nSent ${sentAt} IST`,
      html: `
        <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0a0a0a; border-bottom: 1px solid #e5e5e5; padding-bottom: 12px;">
            New Contact Form Submission
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 100px; font-weight: 600;">From:</td>
              <td style="padding: 8px 0;">${safe.name} &lt;${safe.email}&gt;</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Subject:</td>
              <td style="padding: 8px 0;">${safe.subject}</td>
            </tr>
          </table>
          <div style="margin-top: 24px; padding: 20px; background: #f5f5f5; border-radius: 8px;">
            <p style="color: #666; font-size: 12px; margin: 0 0 8px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">Message</p>
            <p style="margin: 0; color: #0a0a0a; line-height: 1.6; white-space: pre-wrap;">${safe.message}</p>
          </div>
          <p style="margin-top: 24px; color: #999; font-size: 12px;">
            Sent from your portfolio contact form · ${sentAt} IST
          </p>
        </div>
      `,
    });

    // Auto-reply to sender — plain text, fixed wording. It deliberately does
    // not echo the message back, so the form can't relay arbitrary content
    // from your address to someone else's inbox.
    const firstName = safeFirstName(name);
    await transporter.sendMail({
      from: `"Aromal Ramesh" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Thanks for reaching out",
      text: [
        `Hi ${firstName},`,
        "",
        "Thanks for your message. I've received it and will get back to you within 24 hours.",
        "",
        "Talk soon,",
        "Aromal Ramesh",
        OWNER_EMAIL,
      ].join("\n"),
    });

    return NextResponse.json({ success: true, message: "Message sent!" });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again." },
      { status: 500 },
    );
  }
}
