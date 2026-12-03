import { Receiver } from "@upstash/qstash";
import axios from "axios";
import { Request, Response } from "express";
import nodemailer, { Transporter } from "nodemailer";

let smtpTransport: Transporter | null = null;

// Uses Brevo SMTP when BREVO_SMTP_LOGIN + BREVO_SMTP_KEY are set,
// otherwise returns null and the REST API (BREVO_API_KEY) is used.
const getSmtpTransport = (): Transporter | null => {
  const user = process.env.BREVO_SMTP_LOGIN;
  const pass = process.env.BREVO_SMTP_KEY;
  if (!user || !pass) return null;
  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      auth: { user, pass },
    });
  }
  return smtpTransport;
};

const receiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY || "",
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || "",
});

export const sendMailHandler = async (req: Request, res: Response) => {
  const signature = req.headers["upstash-signature"] as string;
  const body = req.body.toString();

  // Local direct mode: accept calls carrying the shared INTERNAL_MAIL_KEY.
  // Only active when INTERNAL_MAIL_KEY is set in this service's .env.
  const internalKey = process.env.INTERNAL_MAIL_KEY;
  const isInternal =
    !!internalKey && req.headers["x-internal-mail-key"] === internalKey;

  if (!isInternal) {
    try {
      await receiver.verify({ signature, body });
    } catch (error) {
      console.log("[qstash] invalid signature", error);
      return res.status(401).json({ message: "Invalid signature" });
    }
  }

  try {
    const { to, subject, html } = JSON.parse(body);
    console.log(`[mail] attempting to send to "${to}" subject "${subject}"`);

    const smtp = getSmtpTransport();
    if (smtp) {
      // Brevo SMTP relay (uses an "xsmtpsib-" SMTP key)
      await smtp.sendMail({
        from: `"HireHeaven" <${process.env.BREVO_SENDER_EMAIL}>`,
        to,
        subject,
        html,
      });
    } else {
      // Brevo REST API (uses an "xkeysib-" API key)
      await axios.post(
        "https://api.brevo.com/v3/smtp/email",
        {
          sender: { name: "HireHeaven", email: process.env.BREVO_SENDER_EMAIL },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        },
        {
          headers: {
            "api-key": process.env.BREVO_API_KEY,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );
    }

    console.log(`Mail has been sent to ${to} via ${smtp ? "SMTP" : "API"}`);
    res.json({ message: "Mail sent" });
  } catch (error: any) {
    console.log("Failed to send mail", error?.response?.data || error.message);
    res.status(500).json({ message: "Failed to send mail" });
  }
};
