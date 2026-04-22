console.log("🔥 NEW AI SERVICE FILE LOADED");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.analyzeWithAI = async (resumeText, jobDescription) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
Return ONLY JSON. No explanation.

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
${jobDescription}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // 🔥 FORCE JSON extraction
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");

    const jsonString = text.substring(start, end + 1);

    console.log("✅ USING NEW CODE");
    console.log("📦 JSON:", jsonString);

    const parsed = JSON.parse(jsonString);

    return parsed;

  } catch (err) {
    console.log("❌ STILL FAIL:", err.message);

    return {
      match_score: 0,
      matched_skills: [],
      missing_skills: [],
      skill_gap_analysis: {
        high_priority: [],
        medium_priority: [],
        low_priority: []
      },
      resume_improvements: ["Parsing failed"],
      learning_roadmap: []
    };
  }
};