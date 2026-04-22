const express = require("express");
const multer = require("multer");

const { analyzeResume } = require("../controllers/resumeController");

const router = express.Router();

const upload = multer({ dest: "uploads/" });

// 🔥 FIX: accept ANY file field (no more Multer error)
router.post(
  "/analyze-resume",
  upload.any(),
  analyzeResume
);

module.exports = router;