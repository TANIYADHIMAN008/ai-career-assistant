import { useState, useRef, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import jsPDF from "jspdf";
import "./App.css";

function App() {
  const [mode, setMode] = useState("chat");

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);

  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    chatRef.current?.scrollTo(0, chatRef.current.scrollHeight);
  }, [messages]);

  // ================= CHAT =================
  const sendMessage = async () => {
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { text: input, sender: "user" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { text: data.reply, sender: "bot" },
      ]);
    } catch {
      toast.error("Chat failed");
    }

    setLoading(false);
  };

  // ================= RESUME =================
  const analyzeResume = async () => {
    if (!file && !resumeText.trim()) {
      return toast.error("Upload or paste resume");
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();

      if (file) formData.append("resume", file);
      if (resumeText) formData.append("resume_text", resumeText);

      const res = await fetch("http://localhost:5000/analyze-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setResult(data);
    } catch {
      toast.error("Analysis failed");
    }

    setLoading(false);
  };

  // ================= PDF DOWNLOAD =================
  const downloadPDF = () => {
    const doc = new jsPDF();

    let y = 10;

    doc.setFontSize(18);
    doc.text("AI Career Assistant Report", 10, y);

    y += 10;

    doc.setFontSize(12);
    doc.text(`Match Score: ${result.match_score}%`, 10, y);

    y += 10;

    doc.setTextColor(0, 128, 0);
    doc.text("Matched Skills:", 10, y);
    y += 7;
    doc.setTextColor(0, 0, 0);
    doc.text(result.matched_skills.join(", "), 10, y);

    y += 10;

    doc.setTextColor(200, 0, 0);
    doc.text("Missing Skills:", 10, y);
    y += 7;
    doc.setTextColor(0, 0, 0);
    doc.text(result.missing_skills.join(", "), 10, y);

    y += 10;

    doc.setTextColor(255, 140, 0);
    doc.text("Improvements:", 10, y);
    y += 7;
    doc.setTextColor(0, 0, 0);
    result.resume_improvements.forEach((i) => {
      doc.text("- " + i, 10, y);
      y += 6;
    });

    y += 5;

    doc.setTextColor(0, 0, 200);
    doc.text("Learning Roadmap:", 10, y);
    y += 7;
    doc.setTextColor(0, 0, 0);

    result.learning_roadmap.forEach((i) => {
      const text = typeof i === "string" ? i : i.description;
      doc.text("- " + text, 10, y);
      y += 6;
    });

    doc.save("AI_Resume_Report.pdf");
  };

  return (
    <div className="app">
      <Toaster />

      {/* HEADER */}
      <h1 className="title">🚀 AI Career Assistant</h1>

      {/* TOGGLE */}
      <div className="toggle">
        <button
          className={mode === "chat" ? "active" : ""}
          onClick={() => setMode("chat")}
        >
          💬 Chat
        </button>
        <button
          className={mode === "resume" ? "active" : ""}
          onClick={() => setMode("resume")}
        >
          📄 Resume
        </button>
      </div>

      {/* CHAT */}
      {mode === "chat" && (
        <>
          <div className="chat-container" ref={chatRef}>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`message ${msg.sender}`}
                style={{ whiteSpace: "pre-line" }}  // ✅ FIX HERE
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="input-box">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask something about resume..."
            />
            <button onClick={sendMessage}>
              {loading ? "..." : "Send"}
            </button>
          </div>
        </>
      )}

      {/* RESUME */}
      {mode === "resume" && (
        <div className="card">
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          {file && <p>📄 {file.name}</p>}

          <textarea
            placeholder="Paste your resume..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />

          <button onClick={analyzeResume}>
            {loading ? "Analyzing..." : "Analyze"}
          </button>

          {result && (
            <div className="result-card">

              <div className="progress">
                <div
                  className="progress-fill"
                  style={{ width: `${result.match_score}%` }}
                >
                  {result.match_score}%
                </div>
              </div>

              <h4>✅ Matched Skills</h4>
              <div className="skills">
                {result.matched_skills.map((s, i) => (
                  <span key={i} className="chip green">{s}</span>
                ))}
              </div>

              <h4>❌ Missing Skills</h4>
              <div className="skills">
                {result.missing_skills.map((s, i) => (
                  <span key={i} className="chip red">{s}</span>
                ))}
              </div>

              <h4>✍️ Improvements</h4>
              <ul>
                {result.resume_improvements.map((i, idx) => (
                  <li key={idx}>{i}</li>
                ))}
              </ul>

              <h4>📚 Learning Roadmap</h4>
              <ul>
                {result.learning_roadmap.map((i, idx) => (
                  <li key={idx}>
                    {typeof i === "string" ? i : i.description}
                  </li>
                ))}
              </ul>

              <button className="download-btn" onClick={downloadPDF}>
                📥 Download PDF
              </button>

            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;