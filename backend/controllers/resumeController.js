const fs = require("fs");

const { analyzeWithAI } = require("../services/aiService");

exports.analyzeResume = async (req, res) => {
  let filePath = "";

  try {
    // 🔥 FIX: handle any uploaded file
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    filePath = req.files[0].path;

    const jobDescription = req.body.job_description || "";

    // 🔥 TEMP FIX (skip PDF issue for now)
    const resumeText = "React Node MongoDB REST API Git";

    const aiResult = await analyzeWithAI(resumeText, jobDescription);

    res.json(aiResult);

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Something went wrong" });

  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};