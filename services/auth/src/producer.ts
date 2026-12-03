import { Client } from "@upstash/qstash";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const qstashClient = new Client({ token: process.env.QSTASH_TOKEN || "" });

export const connectKafka = async () => {
  console.log("✅ QStash client ready");
};

export const publishToTopic = async (topic: string, message: any) => {
  // Local mode: QStash (a cloud service) cannot reach localhost, so post the
  // mail straight to the utils service, authenticated with a shared secret.
  if (process.env.MAIL_MODE === "direct") {
    try {
      await axios.post(
        `${process.env.UPLOAD_SERVICE}/api/utils/send-mail`,
        message,
        { headers: { "x-internal-mail-key": process.env.INTERNAL_MAIL_KEY || "" } }
      );
      console.log(`[mail] sent "${topic}" directly to utils service`);
    } catch (error: any) {
      console.log(
        `[mail] direct send for "${topic}" failed`,
        error?.response?.data || error.message
      );
    }
    return;
  }

  try {
    await qstashClient.publishJSON({
      url: `${process.env.UPLOAD_SERVICE}/api/utils/send-mail`,
      body: message,
    });
    console.log(`[qstash] published message for topic "${topic}"`);
  } catch (error) {
    console.log(`[qstash] failed to publish message for topic "${topic}"`, error);
  }
};

export const disconnectKafka = async () => {};
