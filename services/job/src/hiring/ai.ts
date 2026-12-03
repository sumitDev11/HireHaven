import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const MODEL = "gemini-2.5-flash";

type Part = { text?: string; inlineData?: { mimeType: string; data: string } };

const isRetryable = (error: any) => {
  const text = `${error?.response?.data?.error?.message || error?.message || ""} ${
    error?.response?.status || ""
  }`;
  return /429|500|503|UNAVAILABLE|overloaded|high demand|RESOURCE_EXHAUSTED/i.test(
    text
  );
};

/** Calls Gemini and returns parsed JSON. Retries on overload. */
export const generateJSON = async <T>(parts: Part[], retries = 3): Promise<T> => {
  if (!process.env.API_KEY_GEMINI) {
    throw new Error("API_KEY_GEMINI is not set in the job service .env");
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { data } = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${process.env.API_KEY_GEMINI}`,
        {
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
        },
        { timeout: 120000 }
      );
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("AI returned an empty response");
      const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
      return JSON.parse(clean) as T;
    } catch (error: any) {
      const last = attempt === retries;
      if (last || !(isRetryable(error) || error instanceof SyntaxError)) {
        throw new Error(
          `AI request failed: ${error?.response?.data?.error?.message || error.message}`
        );
      }
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw new Error("AI request failed");
};
