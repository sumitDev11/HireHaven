import express, { json } from "express";
import cloudinary from "cloudinary";

const router = express.Router();

/** Upload/delete are only called by our own backend services (never the browser). */
const internalOnly: express.RequestHandler = (req, res, next) => {
  const key = process.env.INTERNAL_MAIL_KEY;
  if (!key || req.get("x-internal-mail-key") !== key) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  next();
};

/** Only proxy files stored in our own Cloudinary account (prevents open-proxy abuse). */
const isOwnCloudinaryUrl = (raw: string) => {
  try {
    const u = new URL(raw);
    return (
      u.protocol === "https:" &&
      u.hostname === "res.cloudinary.com" &&
      u.pathname.startsWith(`/${process.env.CLOUD_NAME}/`)
    );
  } catch {
    return false;
  }
};

router.post("/upload", internalOnly, async (req, res) => {
  try {
    const { buffer, public_id } = req.body;

    if (public_id) {
      await cloudinary.v2.uploader.destroy(public_id);
    }

    const isPdf = typeof buffer === "string" && buffer.startsWith("data:application/pdf");
    const resourceType = isPdf ? "raw" : "image";

    const cloud = await cloudinary.v2.uploader.upload(buffer, { resource_type: resourceType });

    let url = cloud.secure_url;

    res.json({
      url,
      public_id: cloud.public_id,
    });
  } catch (error: any) {
    res.status(500).json({
      message: error.message,
    }); 
  }
});

router.post("/delete", internalOnly, async (req, res) => {
  try {
    const { public_id } = req.body;

    if (!public_id) {
      return res.status(400).json({ message: "public_id is required" });
    }

    await cloudinary.v2.uploader.destroy(public_id);

    res.json({ message: "File deleted" });
  } catch (error: any) {
    res.status(500).json({
      message: error.message,
    });
  }
});

router.get("/download", async (req, res) => {
  try {
    const { url } = req.query;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ message: "URL parameter required" });
    }
    if (!isOwnCloudinaryUrl(url)) {
      return res.status(400).json({ message: "Invalid file URL" });
    }

    const response = await fetch(url, { redirect: "error" });
    if (!response.ok) {
      return res.status(502).json({ message: "Failed to fetch file from storage" });
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'inline; filename="resume.pdf"');
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const isOverloadedError = (error: any) => {
  const text = `${error?.response?.data?.error?.message || error?.message || ""} ${error?.response?.status || ""}`;
  return /503|UNAVAILABLE|overloaded|high demand/i.test(text);
};

type GeminiContent = {
  role?: string;
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
};

const generateContentWithRetry = async (
  params: { model: string; contents: string | GeminiContent[] },
  retries = 2,
  delayMs = 1500
): Promise<string> => {
  const contents: GeminiContent[] =
    typeof params.contents === "string"
      ? [{ parts: [{ text: params.contents }] }]
      : params.contents;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { data } = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${process.env.API_KEY_GEMINI}`,
        { contents }
      );
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error("Ai did not return a valid text response.");
      }
      return text;
    } catch (error: any) {
      const isLastAttempt = attempt === retries;
      if (!isOverloadedError(error) || isLastAttempt) {
        if (isOverloadedError(error)) {
          throw new Error(
            "The AI service is currently experiencing high demand. Please try again in a minute."
          );
        }
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
  throw new Error("Failed to reach AI service");
};

router.post("/career", async (req, res) => {
  try {
    const { skills } = req.body;

    if (!skills) {
      return res.status(400).json({
        message: "Skills Required",
      });
    }

    const prompt = ` 
Based on the following skills: ${skills}. 
 
Please act as a career advisor and generate a career path suggestion. 
Your entire response must be in a valid JSON format. Do not include any text or markdown 
formatting outside of the JSON structure. 
 
The JSON object should have the following structure: 
{ 
 "summary": "A brief, encouraging summary of the user's skill set and their general job 
title.", 
 "jobOptions": [ 
 { 
"title": "The name of the job role.", 
"responsibilities": "A description of what the user would do in this role.", 
"why": "An explanation of why this role is a good fit for their skills." 
 } 
 ], 
 "skillsToLearn": [ 
 { 
"category": "A general category for skill improvement (e.g., 'Deepen Your Existing Stack 
Mastery', 'DevOps & Cloud').", 
"skills": [ 
 { 
 "title": "The name of the skill to learn.", 
 "why": "Why learning this skill is important.", 
 "how": "Specific examples of how to learn or apply this skill." 
 } 
] 
 } 
 ], 
 "learningApproach": { 
"title": "How to Approach Learning", 
"points": ["A bullet point list of actionable advice for learning."] 
 } 
} 
 `;

    const responseText = await generateContentWithRetry({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let jsonResponse;

    try {
      const rawText = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      if (!rawText) {
        throw new Error("Ai did not return a valid text response.");
      }

      jsonResponse = JSON.parse(rawText);
    } catch (error) {
      return res.status(500).json({
        message: "Ai returned response that was not valid JSON",
        rawResponse: responseText,
      });
    }

    res.json(jsonResponse);
  } catch (error: any) {
    res.status(500).json({
      message: error.message,
    });
  }
});

router.post("/resume-analyser", async (req, res) => {
  try {
    const { pdfBase64 } = req.body;

    if (!pdfBase64) {
      return res.status(400).json({ message: "PDF data is required" });
    }

    const prompt = ` 
You are an expert ATS (Applicant Tracking System) analyzer. Analyze the following resume 
and provide: 
1. An ATS compatibility score (0-100) 
2. Detailed suggestions to improve the resume for better ATS performance 
 
Your entire response must be in valid JSON format. Do not include any text or markdown 
formatting outside of the JSON structure. 
 
The JSON object should have the following structure: 
{ 
  "atsScore": 85, 
  "scoreBreakdown": { 
    "formatting": { 
      "score": 90, 
      "feedback": "Brief feedback on formatting" 
    }, 
    "keywords": { 
      "score": 80, 
      "feedback": "Brief feedback on keyword usage" 
    }, 
    "structure": { 
      "score": 85, 
      "feedback": "Brief feedback on resume structure" 
    }, 
    "readability": { 
      "score": 88, 
      "feedback": "Brief feedback on readability" 
    } 
  }, 
  "suggestions": [ 
    { 
      "category": "Category name (e.g., 'Formatting', 'Content', 'Keywords', 
'Structure')", 
      "issue": "Description of the issue found", 
      "recommendation": "Specific actionable recommendation to fix it", 
      "priority": "high/medium/low" 
    } 
  ], 
  "strengths": [ 
    "List of things the resume does well for ATS" 
  ], 
  "summary": "A brief 2-3 sentence summary of the overall ATS performance" 
} 
 
Focus on: - File format and structure compatibility - Proper use of standard section headings - Keyword optimization - Formatting issues (tables, columns, graphics, special characters) - Contact information placement - Date formatting - Use of action verbs and quantifiable achievements - Section organization and flow 
`;

    const responseText = await generateContentWithRetry({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt,
            },
            {
              inlineData: {
                mimeType: "application/pdf",
                data: pdfBase64.replace(/^data:application\/pdf;base64,/, ""),
              },
            },
          ],
        },
      ],
    });

    let jsonResponse;

    try {
      const rawText = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      if (!rawText) {
        throw new Error("Ai did not return a valid text response.");
      }

      jsonResponse = JSON.parse(rawText);
    } catch (error) {
      return res.status(500).json({
        message: "Ai returned response that was not valid JSON",
        rawResponse: responseText,
      });
    }

    res.json(jsonResponse);
  } catch (error: any) {
    res.status(500).json({
      message: error.message,
    });
  }
});

export default router;
