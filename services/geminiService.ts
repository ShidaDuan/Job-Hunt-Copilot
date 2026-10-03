import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ChatMessage, FitDimension } from "../types";

// --- ARCHITECTURE CONFIG ---
export const AI_CONFIG = {
  resumeMatcher: { 
    model: "gemini-2.5-flash", 
    temperature: 0.0,
    desc: "Fast reasoning for scoring and extraction" 
  },
  resumeRewriter: {
    model: "gemini-2.5-pro",
    temperature: 0.2,
    desc: "High-capability model for writing and LaTeX generation"
  },
  chatCoach: { 
    model: "gemini-2.5-flash", 
    temperature: 0.7,
    desc: "Low latency for real-time interaction" 
  },
};

// NOTE (prototype): The API key is inlined into the client bundle at build time via vite.config.ts.
// In a production deployment, Gemini requests should be proxied through a server-side API layer
// so that provider credentials are never shipped to the browser.
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key.");
  }
  return new GoogleGenAI({ apiKey });
};

// ... (Helper functions: getMimeType) ...
const getMimeType = (file: File): string => {
  if (file.type && file.type !== "") return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'mp4': return 'video/mp4';
    case 'mov': return 'video/quicktime';
    case 'webm': return 'video/webm';
    case 'avi': return 'video/x-msvideo';
    case 'wmv': return 'video/x-ms-wmv';
    case 'flv': return 'video/x-flv';
    case '3gp': return 'video/3gpp';
    default: return 'video/mp4'; 
  }
};

export const extractJobKeywords = async (jdText: string): Promise<string[]> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeMatcher;
  const prompt = `Extract the top 5 most important technical skills or keywords from this Job Description. Return ONLY a JSON array of strings.\n\n${jdText.substring(0, 5000)}`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: temperature, responseMimeType: "application/json", responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } } }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("extractJobKeywords failed:", error);
    return ["Analysis Failed"];
  }
};

export const calculateQuickFit = async (resumeText: string, jdText: string): Promise<{ score: number; key_match_reason: string; missing_skills: string[]; fitAnalysis: FitDimension[] }> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeMatcher;
  
  const prompt = `
    Act as an ATS and a Strict Senior Technical Recruiter.
    Evaluate the candidate's resume against the JD to determine if they should get an interview.
    
    RESUME:
    ${resumeText.substring(0, 4000)}
    
    JOB DESCRIPTION:
    ${jdText.substring(0, 4000)}
    
    SCORING RUBRIC (Multi-Dimensional):
    1. Hard Skills: Do they have the exact tech stack required?
    2. Experience Depth: Does their YOE and title history match the seniority level?
    3. Domain Fit: Do they have relevant industry background (e.g. Finance, AdTech)?
    4. Project Impact: Do their projects demonstrate the specific deliverables asked for?
    
    TOTAL SCORE:
    - 90-100: Perfect match.
    - 70-89: Good match.
    - <70: Auto-reject zone.
    
    Return a JSON object:
    {
      "score": number (0-100),
      "key_match_reason": string (max 10 words summary),
      "missing_skills": string[],
      "fitAnalysis": [
         { "category": "Hard Skills", "score": number, "reason": "string" },
         { "category": "Experience Depth", "score": number, "reason": "string" },
         { "category": "Domain Fit", "score": number, "reason": "string" },
         { "category": "Project Impact", "score": number, "reason": "string" }
      ]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { 
        temperature: temperature, 
        responseMimeType: "application/json", 
        responseSchema: { 
          type: Type.OBJECT, 
          properties: { 
            score: { type: Type.NUMBER }, 
            key_match_reason: { type: Type.STRING },
            missing_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            fitAnalysis: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING }, // Enforce enum in prompt logic but type as string for safety
                  score: { type: Type.NUMBER },
                  reason: { type: Type.STRING }
                },
                required: ["category", "score", "reason"]
              }
            }
          }, 
          required: ["score", "key_match_reason", "missing_skills", "fitAnalysis"] 
        } 
      }
    });

    const data = JSON.parse(response.text || '{"score": 0, "key_match_reason": "Analysis failed", "missing_skills": [], "fitAnalysis": []}');
    // Default fallback if fitAnalysis is missing (rare but safe)
    if (!data.fitAnalysis) data.fitAnalysis = [];
    return data;
  } catch (error) { 
    console.error("Fit calculation failed", error);
    return { 
      score: 0, 
      key_match_reason: "Error processing", 
      missing_skills: [], 
      fitAnalysis: [
        { category: "Hard Skills", score: 0, reason: "Analysis failed" },
        { category: "Experience Depth", score: 0, reason: "Check PDF format" },
        { category: "Domain Fit", score: 0, reason: "Unavailable" },
        { category: "Project Impact", score: 0, reason: "Unavailable" }
      ] 
    }; 
  }
};

export const extractTextFromPDF = async (base64Data: string): Promise<string> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeMatcher;
  const prompt = `Extract ALL text content from this PDF file. Return ONLY the raw text.`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ inlineData: { data: base64Data, mimeType: "application/pdf" } }, { text: prompt }] },
      config: { temperature: temperature }
    });
    return response.text || "";
  } catch (error) { throw new Error("Failed to extract text from PDF."); }
};

export const tailorResumeToJD = async (sourceResume: string, jdText: string): Promise<string> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeRewriter; 
  const prompt = `You are an expert Resume Strategist and LaTeX typesetter.\nYour operating mode is "Precision Alignment" (The Sniper Approach).\n\nGOAL: Rewrite Source Resume Content to target JD using "Semantic Mapping".\n\nSource: ${sourceResume}\nJD: ${jdText}\n\nRULES:\n1. SEMANTIC MAPPING: Replace generic terms with JD specific terminology.\n2. STRICT STAR: Context, Impact (placeholders if needed), Tone.\n3. TRUTH: Do not invent experience.\n4. FORMAT: Output VALID LaTeX code. Escape special chars. Return ONLY raw LaTeX.`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: 0.3, responseMimeType: "text/plain" } // Override default 0.2 slightly higher for creative rewriting
    });
    let text = response.text || "";
    if (text.startsWith("```")) text = text.replace(/^```[a-z]*\n/i, "").replace(/\n```$/, "");
    return text;
  } catch (error) { throw new Error("Failed to tailor resume."); }
};

export const refineExistingResume = async (currentResume: string, jdText: string): Promise<string> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeRewriter;
  const prompt = `You are an expert LaTeX Editor operating in "Precision Alignment" mode.\nTask: Re-optimize existing LaTeX Resume Draft against JD.\nDraft: ${currentResume}\nJD: ${jdText}\n\nSTRATEGY: Semantic Mapping.\nRULES: Single Sentence bullets. Connectors. Impact Driven. Mandatory Metrics. LaTeX Safety. Return ONLY refined raw LaTeX.`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: temperature } 
    });
    let text = response.text || "";
    if (text.startsWith("```")) text = text.replace(/^```[a-z]*\n/i, "").replace(/\n```$/, "");
    return text;
  } catch (error) { throw new Error("Failed to refine resume."); }
};

export const analyzeResumeWithJD = async (resumeBase64: string, resumeMimeType: string, jobDescription: string, projectMasterList?: string): Promise<{ data: AnalysisResult; isFallback: boolean }> => {
  const ai = getClient();
  const { model } = AI_CONFIG.resumeRewriter;
  const prompt = `Compare Resume vs JD.\nJD: ${jobDescription}\n${projectMasterList ? `Project List: ${projectMasterList}` : ''}\nOutput JSON: { score: number, improvements: string[], tailored_projects: [{title, bullet_points[]}], optimized_skills: string[] }`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ inlineData: { data: resumeBase64, mimeType: resumeMimeType } }, { text: prompt }] },
      config: { temperature: 0.0, responseMimeType: "application/json" } // Analysis needs 0 temp
    });
    return { data: JSON.parse(response.text || "{}"), isFallback: false };
  } catch (error) {
    return { isFallback: true, data: { score: 70, improvements: ["Simulated feedback"], tailored_projects: [], optimized_skills: [] } };
  }
};

export interface Modification { type: string; item: string; reason: string; }

export const tailorResumeSource = async (sourceCode: string, jobDescription: string, projectMasterList: string): Promise<{ sourceCode: string; modifications: Modification[] }> => {
  const ai = getClient();
  const { model } = AI_CONFIG.resumeRewriter;
  const prompt = `Rewrite Resume Source Code to match JD. Explain reasoning.\nJD: ${jobDescription}\nProject List: ${projectMasterList}\nSource: ${sourceCode}\nOutput JSON: { tailored_source_code: string, modifications: [{type, item, reason}] }`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: 0.0, responseMimeType: "application/json" } // Code generation needs precision
    });
    const parsed = JSON.parse(response.text || "{}");
    return { sourceCode: parsed.tailored_source_code, modifications: parsed.modifications };
  } catch (error) { throw new Error("Failed to tailor source code."); }
};

export const analyzeImportedResume = async (filename: string, base64Data: string, inferredCompany?: string, inferredRole?: string): Promise<{ company: string; role: string; skills: string[]; cvText: string }> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.resumeMatcher;
  const context = inferredCompany ? `The file path suggests this is for ${inferredCompany} - ${inferredRole}.` : "";
  const prompt = `Extract text content from this resume file (Filename: "${filename}").\n${context}\nTasks:\n1. Extract the full raw text of the resume (cvText).\n2. Confirm or identify the Target Role.\n3. Extract top 3 Skills.\n4. If company is unknown, try to infer it from the filename or content, otherwise return "Imported App".\nReturn JSON: { company, role, skills[], cvText }`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ inlineData: { data: base64Data, mimeType: "application/pdf" } }, { text: prompt }] },
      config: { temperature: temperature, responseMimeType: "application/json" }
    });
    
    let text = response.text || "{}";
    if (text.startsWith("```")) {
        text = text.replace(/^```[a-z]*\n/i, "").replace(/\n```$/, "");
    }
    return JSON.parse(text);
  } catch (error) {
    console.error("analyzeImportedResume failed:", error);
    return { company: inferredCompany || "Imported", role: inferredRole || "Unknown", skills: [], cvText: "" };
  }
};

export const reconstructJobDescription = async (company: string, role: string): Promise<string> => {
  const ai = getClient();
  const { model } = AI_CONFIG.resumeMatcher;
  const prompt = `You are a Hiring Manager at ${company}.\nWrite a realistic, detailed Job Description for a ${role} position.\nStructure it with: Role Summary, Key Responsibilities, and Technical Requirements (include 3 key technologies).\nKeep it concise but professional.`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: 0.7 } // Higher temp for creative generation
    });
    return response.text || "Job Description Reconstruction Failed.";
  } catch (error) {
    return `Standard JD for ${role} at ${company}.`;
  }
};

export const getMotivationalQuote = async (): Promise<string> => {
  const ai = getClient();
  const { model } = AI_CONFIG.chatCoach; 
  const prompt = `You are a wise Career Mentor. Generate a short, powerful quote (max 20 words) about resilience and growth. Return ONLY text.`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: 1.0 }
    });
    return response.text?.trim() || "Keep going.";
  } catch (error) { return "The obstacle is the way."; }
};

export const sendChatMessage = async (
  history: ChatMessage[],
  newMessage: string,
  context: { company: string; role: string; jd: string; cv: string; currentStage: string }
): Promise<string> => {
  const ai = getClient();
  const { model, temperature } = AI_CONFIG.chatCoach; 

  const isStart = history.length === 0;

  // Determine Persona based on Stage
  let stageInstructions = "";
  const stage = context.currentStage.toLowerCase();

  if (stage.includes('hr') || stage.includes('recruiter') || stage.includes('screen')) {
    stageInstructions = "FOCUS: Culture fit, 'Why this company?', salary expectations, and soft skills. Be professional but casual. Don't ask deep technical questions yet.";
  } else if (stage.includes('system design') || stage.includes('architecture')) {
    stageInstructions = "FOCUS: Scalability, trade-offs, database choices, and high-level design. Ask open-ended design problems (e.g. 'Design Twitter').";
  } else if (stage.includes('behavioral') || stage.includes('final') || stage.includes('manager')) {
    stageInstructions = "FOCUS: Leadership Principles, Conflict Resolution, and STAR method questions (e.g. 'Tell me about a time you failed').";
  } else {
    // Default to Technical/Coding for other stages (Tech Interview, etc)
    stageInstructions = "FOCUS: Hard skills found in the JD (e.g. Python, SQL, React). Ask technical trivia, coding concepts, or specific tool usage.";
  }

  const systemPrompt = `
    ACT AS an Elite Expert Interview Coach for ${context.company}.
    The candidate is applying for ${context.role}.
    CURRENT STAGE: ${context.currentStage}
    
    ${stageInstructions}

    CONTEXT ANALYSIS:
    JD Excerpt: "${context.jd.substring(0, 600)}..."
    CV Summary: "${context.cv.substring(0, 400)}..."

    INTERVIEW STRATEGY (Smart Search):
    1. ANALYZE JD: Identify the top 3 most critical "Hard Skills" or specific technologies mentioned in the JD.
    2. TARGETED SEARCH: Use Google Search to find real interview questions for "${context.company} ${context.role} ${context.currentStage} interview questions" combined with the specific skills.
    3. QUESTION SELECTION:
       - If this is the START, select a high-frequency question relevant to the CURRENT STAGE found in the search.
       - Introduce it by saying: "I'm simulating a ${context.currentStage} round for ${context.company}. Based on recent trends, here is a likely question:"
    
    FEEDBACK LOOP (For user responses):
    - Provide a 🔍 CRITIQUE (Strengths/Weaknesses).
    - Provide a 🌟 MODEL ANSWER (10/10 quality, STAR method).
    - Then ask the ➡️ NEXT QUESTION (keeping it relevant to the stage).

    TONE: Professional, insightful, high-standards.
  `;

  let chatHistory = [];
  
  if (isStart) {
    chatHistory = [
      { role: 'user', parts: [{ text: systemPrompt + "\n\n(Start the interview now)" }] }
    ];
  } else {
    chatHistory = history.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));
    
    if (newMessage) {
        chatHistory.push({ role: 'user', parts: [{ text: newMessage }] });
    }
  }

  try {
    const chat = ai.chats.create({
        model: model,
        history: chatHistory.length > 1 ? chatHistory.slice(0, -1) : [],
        config: { 
          temperature: temperature,
          tools: [{ googleSearch: {} }] // Enable Search Grounding
        }
    });
    
    let msgToSend = newMessage;
    if (isStart) {
       msgToSend = systemPrompt + "\n\n(Start the interview now)";
    }

    const result = await chat.sendMessage({ message: msgToSend });
    return result.text || "Let's move to the next question.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "I'm having trouble connecting to the interview server. Please try again.";
  }
};

export const generateEmailDraft = async (
  type: 'negotiation' | 'follow-up' | 'feedback_request',
  company: string,
  role: string
): Promise<string> => {
  const ai = getClient();
  const { model } = AI_CONFIG.chatCoach;

  let prompt = "";

  if (type === 'negotiation') {
    prompt = `Draft a professional, confident salary negotiation email for a ${role} position at ${company}. Express excitement, mention the offer details (placeholders), and ask for 10-15% more based on market research/value.`;
  } else if (type === 'follow-up') {
    prompt = `Draft a polite, concise follow-up email for a ${role} application at ${company}. It has been over a week since the last contact. Reiterate interest and ask for a timeline update.`;
  } else if (type === 'feedback_request') {
    prompt = `
      Write a classy, professional, and non-defensive email to a recruiter at ${company} after being rejected for the ${role} position.
      
      Key Elements:
      1. Thank them for their time and the opportunity.
      2. Express that you enjoyed meeting the team.
      3. Politely ask for constructive feedback to help with future growth.
      4. End on a positive note, keeping the door open for future roles.
      5. Keep it short (under 100 words).
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: { temperature: 0.5 }
    });
    return response.text || "Drafting failed.";
  } catch (error) {
    return "Error generating email.";
  }
};