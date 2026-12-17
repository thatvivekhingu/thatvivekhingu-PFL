"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  IconDownload,
  IconPrinter,
  IconExternalLink,
  IconMail,
  IconBrandLinkedin,
  IconBrandGithub,
  IconMapPin,
  IconAward,
  IconBook,
  IconCode,
  IconCpu,
  IconSparkles,
  IconX,
  IconCheck,
} from "@tabler/icons-react";
import { motion, AnimatePresence } from "motion/react";
import { playTapSound } from "@/lib/sound";

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ResumeModal({ isOpen, onClose }: ResumeModalProps) {
  const [activeTab, setActiveTab] = useState<"interactive" | "document">("interactive");
  const [copied, setCopied] = useState(false);
  const [activeSkillFilter, setActiveSkillFilter] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyEmail = () => {
    playTapSound("chime");
    navigator.clipboard.writeText("hinguvivek05@gmail.com");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    playTapSound("pop");
    const link = document.createElement("a");
    link.href = "/resume.pdf";
    link.download = "Vivek_Hingu_Resume.pdf";
    link.click();
  };

  const handlePrint = () => {
    playTapSound("pop");
    window.print();
  };

  const skillsData = [
    {
      category: "Programming & Core Concepts",
      skills: ["Python", "Java", "C", "Machine Learning", "Deep Learning", "NLP", "Computer Vision", "Pose Estimation", "Classification", "Regression", "Feature Engineering", "Model Evaluation"],
      color: "from-cyan-500/20 to-blue-500/20 border-cyan-500/30 text-cyan-400",
    },
    {
      category: "Frameworks & Libraries",
      skills: ["Scikit-learn", "TensorFlow", "PyTorch", "NumPy", "Pandas", "Matplotlib", "OpenCV", "MediaPipe", "Streamlit", "LangChain", "LangGraph"],
      color: "from-blue-500/20 to-indigo-500/20 border-blue-500/30 text-blue-400",
    },
    {
      category: "Generative AI & Voice",
      skills: ["OpenAI API", "Gemini API", "Grok API", "Groq API (Llama 3.3)", "RAG", "LLM", "Prompt Engineering", "Embeddings", "Vector Databases", "gTTS (Voice AI)"],
      color: "from-purple-500/20 to-pink-500/20 border-purple-500/30 text-purple-400",
    },
    {
      category: "Databases, Tools & Platforms",
      skills: ["SQL", "SQLite", "MongoDB", "PostgreSQL", "Git", "GitHub", "VS Code", "Jupyter Notebook", "WebRTC", "Streamlit Cloud"],
      color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400",
    },
  ];

  const projects = [
    {
      title: "AI Based Gym Coach",
      tech: ["Python", "Streamlit", "WebRTC", "MediaPipe", "OpenCV", "Groq (Llama 3.3 70B)", "gTTS"],
      points: [
        "Problem: Home workouts have no instant form feedback, so bad posture goes unnoticed.",
        "Built: Real-time coach using MediaPipe's 33 3D landmarks and joint-angle rules for rep counting and wrong-form detection across 10 exercises, plus a Groq + gTTS voice pipeline.",
        "Result: 93-100% pose detection on squats, push-ups, curls and lunges (180-frame clips) at 59-71 ms per frame; shoulder press weakest at 61%.",
        "Impact: Webcam-only live coaching, deployed on Streamlit Cloud.",
      ],
      link: "https://github.com/thatvivekhingu/Ai-Based-Gym-Coach",
      liveUrl: "https://ai-based-gym-coach-v1.streamlit.app/",
    },
    {
      title: "AI Startup Success Predictor",
      tech: ["Python", "Scikit-learn", "FastAPI", "React", "SQLAlchemy", "JWT", "Docker"],
      points: [
        "Problem: Founders and investors lack a data-driven way to judge early-stage startup success.",
        "Built: Trained on 66,368 Crunchbase records with engineered features; compared Logistic Regression, Random Forest and Gradient Boosting.",
        "Result: Gradient Boosting reached ROC-AUC 83.1%, accuracy 74.9% and recall 80.4% (Acquired/IPO vs Closed).",
        "Impact: Delivered as a FastAPI + React app with JWT auth, prediction history and feature-importance insights.",
      ],
      link: "https://github.com/thatvivekhingu/Ai_Startup_Success_Predictor",
    },
    {
      title: "Bharat Bhasha AI",
      tech: ["Node.js", "Express", "Groq (Llama 3.3 70B)", "RAG", "JavaScript", "Vercel"],
      points: [
        "Problem: Most AI assistants serve English first, leaving regional-language speakers underserved.",
        "Built: 10-language assistant (Hindi, Gujarati, Tamil, etc.) with speech-to-text, voice-call mode and web-search augmentation.",
        "RAG: Added retrieval over source documents (chunking, embeddings, vector search); evaluated with RAGAS faithfulness and answer relevancy on a hand-built question set.",
        "Impact: Voice-first access to AI in regional languages, live on Vercel.",
      ],
      link: "https://github.com/thatvivekhingu/Bharat_Bhasha_Ai",
    },
  ];

  const achievements = [
    { title: "2nd Place", desc: "Flinders University AI Competition, Ahmedabad (AUD 300 prize)" },
    { title: "Top 10 Finalist", desc: "AIT Hackathon 2K25" },
    { title: "1st Place", desc: "Robo Soccer Competition" },
    { title: "Google Cloud Arcade Champion 2025", desc: "Cloud Computing & Generative AI Challenges" },
  ];

  const certs = [
    { title: "ML (Elite)", issuer: "NPTEL", date: "2026" },
    { title: "Data Analysis with Python", issuer: "freeCodeCamp", date: "2025" },
    { title: "Python for Data Science & AI", issuer: "IBM", date: "2025" },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9000] flex items-center justify-center p-3 sm:p-6 pt-16 sm:pt-20 overflow-y-auto bg-black/85 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl max-h-[85vh] sm:max-h-[90vh] overflow-y-auto rounded-3xl border border-cyan-500/40 bg-zinc-950/95 backdrop-blur-2xl shadow-2xl p-4 sm:p-8 space-y-6 scrollbar-thin scrollbar-thumb-muted"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <IconCpu className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  VIVEK HINGU — RESUME
                </h2>
                <p className="text-xs text-muted-foreground">AI/ML Engineer</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/60 bg-background/60 hover:bg-muted text-xs font-semibold transition-colors"
              >
                <IconPrinter className="h-4 w-4" />
                <span>Print</span>
              </button>

              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 transition-all hover:scale-105 active:scale-95"
              >
                <IconDownload className="h-4 w-4" />
                <span>Download PDF</span>
              </button>

              <button
                onClick={() => {
                  playTapSound("pop");
                  onClose();
                }}
                className="p-2 rounded-xl border border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* View Switcher */}
          <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-muted/60 border border-border/40 text-xs font-semibold">
            <div className="flex gap-1">
              <button
                onClick={() => {
                  playTapSound("pop");
                  setActiveTab("interactive");
                }}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "interactive"
                    ? "bg-background text-foreground shadow-sm font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                ✨ Interactive View
              </button>
              <button
                onClick={() => {
                  playTapSound("pop");
                  setActiveTab("document");
                }}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "document"
                    ? "bg-background text-foreground shadow-sm font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                📄 Paper Document
              </button>
            </div>

            <a
              href="/resume"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-cyan-400 hover:underline text-xs"
            >
              <span>Open in Full Page</span>
              <IconExternalLink className="h-3 w-3" />
            </a>
          </div>

          {/* Content Body */}
          {activeTab === "interactive" ? (
            <div className="space-y-6">
              {/* Summary & Contact */}
              <div className="p-4 sm:p-6 rounded-2xl border border-cyan-500/20 bg-cyan-950/10 space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  AI/ML Engineering student with expertise in Python, Machine Learning, Deep Learning, Computer Vision and Generative AI. Experienced in building end-to-end AI applications powered by LLMs, RAG, NLP and real-time pose estimation, with a strong focus on scalable backend systems and practical real-world solutions.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/40 bg-background/60 text-muted-foreground hover:text-foreground"
                  >
                    {copied ? <IconCheck className="h-3.5 w-3.5 text-emerald-400" /> : <IconMail className="h-3.5 w-3.5 text-cyan-400" />}
                    <span>{copied ? "Copied!" : "hinguvivek05@gmail.com"}</span>
                  </button>
                  <a
                    href="https://linkedin.com/in/vivekhingu"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/40 bg-background/60 text-muted-foreground hover:text-foreground"
                  >
                    <IconBrandLinkedin className="h-3.5 w-3.5 text-blue-400" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href="https://github.com/thatvivekhingu"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/40 bg-background/60 text-muted-foreground hover:text-foreground"
                  >
                    <IconBrandGithub className="h-3.5 w-3.5 text-purple-400" />
                    <span>GitHub</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/40 bg-background/40 text-muted-foreground">
                    <IconMapPin className="h-3.5 w-3.5 text-amber-500" />
                    <span>Ahmedabad, Gujarat</span>
                  </span>
                </div>
              </div>

              {/* Education */}
              <div className="p-4 rounded-xl border border-border/60 bg-background/60 flex flex-col sm:flex-row justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-foreground">SAL College of Engineering, Ahmedabad</h3>
                  <p className="text-xs font-semibold text-cyan-400">BE – Information Technology (2023 – 2027)</p>
                </div>
                <span className="self-start sm:self-center px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                  CGPA: 8.61 / 10
                </span>
              </div>

              {/* Skills */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  <IconCode className="h-4 w-4 text-indigo-400" />
                  Technical Skills
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {skillsData.map((group) => (
                    <div key={group.category} className={`p-3.5 rounded-xl border bg-gradient-to-br space-y-2 ${group.color}`}>
                      <p className="text-[11px] font-bold uppercase tracking-wider">{group.category}</p>
                      <div className="flex flex-wrap gap-1">
                        {group.skills.map((s) => (
                          <span
                            key={s}
                            onClick={() => setActiveSkillFilter(activeSkillFilter === s ? null : s)}
                            className={`text-[11px] px-2 py-0.5 rounded font-medium cursor-pointer ${
                              activeSkillFilter === s
                                ? "bg-foreground text-background font-bold"
                                : "bg-background/80 text-foreground border border-border/30"
                            }`}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Projects */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  <IconSparkles className="h-4 w-4 text-amber-500" />
                  Featured Projects
                </h3>
                <div className="space-y-3">
                  {projects.map((proj) => (
                    <div key={proj.title} className="p-4 rounded-xl border border-border/60 bg-background/60 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-foreground">{proj.title}</h4>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {proj.liveUrl && (
                            <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                              <span>Live Demo</span>
                              <IconExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <a href={proj.link} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
                            <span>GitHub</span>
                            <IconExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {proj.tech.map((t) => (
                          <span key={t} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{t}</span>
                        ))}
                      </div>
                      <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                        {proj.points.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Achievements & Certifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-950/10 space-y-2">
                  <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1">
                    <IconAward className="h-4 w-4" /> Achievements
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    {achievements.map((a) => (
                      <div key={a.title} className="p-2 rounded bg-background/50 border border-amber-500/20">
                        <p className="font-bold text-amber-400">{a.title}</p>
                        <p className="text-[11px] text-muted-foreground">{a.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-950/10 space-y-2">
                  <h4 className="text-xs font-bold text-indigo-400 flex items-center gap-1">
                    <IconBook className="h-4 w-4" /> Certifications
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    {certs.map((c) => (
                      <div key={c.title} className="p-2 rounded bg-background/50 border border-indigo-500/20 flex justify-between gap-1">
                        <div>
                          <p className="font-bold text-foreground">{c.title}</p>
                          <p className="text-[10px] text-indigo-400">{c.issuer}</p>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">{c.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full rounded-2xl border border-border/60 bg-white p-2 shadow-xl flex justify-center">
                <Image
                  src="/resume.png"
                  alt="Vivek Hingu Resume Document"
                  width={800}
                  height={1000}
                  className="w-full max-w-2xl h-auto object-contain rounded border border-zinc-200"
                  priority
                />
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
