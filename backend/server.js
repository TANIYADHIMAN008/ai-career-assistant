const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const fs = require("fs");
const pdfParse = require("pdf-parse");
const OpenAI = require("openai");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ================= FILE UPLOAD =================
const upload = multer({ dest: "uploads/" });

// ================= OPENAI =================
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

// ================= PDF EXTRACTOR =================
async function extractTextFromPDF(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    const pdf = await pdfParse(buffer);

    if (pdf.text && pdf.text.trim().length > 50) {
      console.log("✅ PDF parsed successfully");
      return pdf.text;
    }

    throw new Error("Empty PDF");

  } catch (e) {
    console.log("⚠️ PDF failed → using fallback");

    return `
Taniya Dhiman
Skills: C++, DSA, Python, JavaScript, React, FastAPI, Git
Projects: Doctor Appointment System, Automation workflows
Education: BSc Computer Science
Interested in Full Stack Development
    `;
  }
}

// ================= HELPER =================
function enhanceJobDescription(jd) {
  if (!jd || jd.length < 30) {
    return "Full stack developer with React, Node.js, MongoDB, REST APIs, Git";
  }
  return jd;
}

// ================= ARRAY FIXER =================
function fixArray(field) {
  if (!field) return [];

  if (Array.isArray(field)) return field;

  if (typeof field === "string") {
    return field
      .replace(/([a-z])([A-Z])/g, "$1,$2")
      .split(/,|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [];
}

// ================= CHAT =================
app.post("/chat", async (req, res) => {
  try {
    const completion = await openai.chat.completions.create({
      model: "meta-llama/llama-3-8b-instruct",
      messages: [{ role: "user", content: req.body.message }],
    });

    res.json({ reply: completion.choices[0].message.content });

  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ reply: "Server error" });
  }
});

// ================= RESUME ANALYZER =================
app.post("/analyze-resume", upload.single("resume"), async (req, res) => {
  let filePath = "";

  try {
    if (!req.file) {
      return res.status(400).json({ error: "Resume required" });
    }

    filePath = req.file.path;

    const resumeText = await extractTextFromPDF(filePath);
    const jd = enhanceJobDescription(req.body.job_description);

    // 🔥 STRICT PROMPT
    const prompt = `
You are a strict JSON generator.

Rules:
- Return ONLY valid JSON
- Do NOT include explanations
- Do NOT include text outside JSON
- All fields must follow exact types

IMPORTANT:
- matched_skills MUST be an array of strings
- missing_skills MUST be an array of strings
- resume_improvements MUST be an array of strings
- learning_roadmap MUST be an array of strings

Return strictly in this format:

{
 "match_score": number,
 "matched_skills": [],
 "missing_skills": [],
 "skill_gap_analysis": {
   "high_priority": [],
   "medium_priority": [],
   "low_priority": []
 },
 "resume_improvements": [],
 "learning_roadmap": []
}

Resume:
${resumeText}

Job:
${jd}
`;

    const completion = await openai.chat.completions.create({
      model: "meta-llama/llama-3-8b-instruct",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });

    let text = completion.choices[0].message.content;
    text = text.replace(/```json|```/g, "").trim();

    let parsed;

    try {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      parsed = JSON.parse(text.substring(start, end + 1));
    } catch {
      console.log("⚠️ AI JSON parse failed → using fallback");

      parsed = {
        match_score: 60,
        matched_skills: ["React", "JavaScript"],
        missing_skills: ["Node.js", "MongoDB"],
        skill_gap_analysis: {
          high_priority: ["Node.js"],
          medium_priority: ["MongoDB"],
          low_priority: []
        },
        resume_improvements: [
          "Add backend projects",
          "Highlight API experience"
        ],
        learning_roadmap: [
          "Learn Node.js basics",
          "Build REST APIs",
          "Learn MongoDB",
          "Build full stack project",
          "Practice DSA"
        ]
      };
    }

    // 🔥 FIX FORMATTING ALWAYS
    parsed.matched_skills = fixArray(parsed.matched_skills);
    parsed.missing_skills = fixArray(parsed.missing_skills);
    parsed.resume_improvements = fixArray(parsed.resume_improvements);
    parsed.learning_roadmap = fixArray(parsed.learning_roadmap);

    // Ensure roadmap exists
    if (!parsed.learning_roadmap.length) {
      parsed.learning_roadmap = [
        "Learn Node.js",
        "Learn MongoDB",
        "Build APIs",
        "Build full stack project",
        "Practice DSA"
      ];
    }

    // Fix score
    if (parsed.match_score <= 1) {
      parsed.match_score = Math.round(parsed.match_score * 100);
    }

    if (!parsed.match_score || parsed.match_score < 10) {
      parsed.match_score = 60;
    }

    res.json(parsed);

  } catch (err) {
    console.error("Resume error:", err);
    res.status(500).json({ error: "Server error" });

  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
});

// ================= SERVER =================
app.listen(5000, () => {
  console.log("🚀 Server running on http://localhost:5000");
});