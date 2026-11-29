
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));
// Connect to Gemini
if (!process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is missing from .env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Generate Gemini response with retry
async function generateAI(prompt) {
  let response;
  const attempts = 3;

  for (let i = 1; i <= attempts; i++) {
    try {
      response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt
      });

      return response.text;

    } catch (error) {
      console.error("GEMINI ATTEMPT ERROR:", error.message);
      console.error("ERROR CAUSE:", error.cause);

      const temporaryError =
        error.status === 503 ||
        error.status === 429 ||
        error.message === "fetch failed";

      if (temporaryError && i < attempts) {
        console.log(`Retrying request... (${i + 1}/${attempts})`);
        await new Promise(resolve => setTimeout(resolve, 5000 * i));
      } else {
        throw error;
      }
    }
  }

  throw new Error("Unable to generate AI response.");
}

// Test route
app.get("/", (req, res) => {
  res.send("SUNY Backend is running successfully!");
});

// ========================================
// Child Development Analysis
// ========================================

app.post("/api/development-analysis", async (req, res) => {
  console.log("SUNY: Development analysis request received");

  try {
    const {
      age,
      motor,
      language,
      social,
      cognitive,
      interests,
      previousProgress
    } = req.body;

    if (!age || !motor || !language || !social || !cognitive) {
      return res.status(400).json({
        success: false,
        error: "Please provide all required information."
      });
    }

    const prompt = `
      You are SUNY, a child development educational assistant.

      Analyze the following child development information.

      Child information:
      Age: ${age}
      Motor skills: ${motor}
      Language skills: ${language}
      Social skills: ${social}
      Cognitive skills: ${cognitive}
      Interests: ${interests || "Not specified"}
      Previous progress: ${previousProgress || "Not specified"}

      Respond in clear and simple Arabic.

      Include:
      1. A simple development summary.
      2. Observations about the four development areas.
      3. Age-appropriate activities based on the child's interests.
      4. Suggestions for parents.

      Do not diagnose medical or developmental conditions.
      Do not claim that the child has a developmental delay.
      If parents have concerns, recommend consulting a qualified specialist.
      Use supportive and reassuring language.
    `;

    const analysis = await generateAI(prompt);

    console.log("SUNY: Development analysis completed");

    res.json({
      success: true,
      analysis
    });

  } catch (error) {
    console.error("SUNY DEVELOPMENT ERROR:", error);

    res.status(500).json({
      success: false,
      error: "Unable to generate development analysis."
    });
  }
});

// ========================================
// AI Symptom Analysis
// ========================================

app.post("/api/symptom-analysis", async (req, res) => {
  console.log("SUNY: Symptom analysis request received");

  try {
    const {
      childName,
      age,
      symptoms,
      temperature,
      duration,
      notes
    } = req.body;

    // Validate required information
    if (
      !childName ||
      !symptoms ||
      !duration
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide the child's name, symptoms, and duration."
      });
    }

    // Validate age if provided
    if (
      age !== null &&
      age !== undefined &&
      (!Number.isFinite(Number(age)) || Number(age) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid child age."
      });
    }

    // Validate temperature if provided
    if (
      temperature !== null &&
      temperature !== undefined &&
      temperature !== "" &&
      (
        !Number.isFinite(Number(temperature)) ||
        Number(temperature) < 30 ||
        Number(temperature) > 45
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid temperature."
      });
    }

   
const prompt = `
  You are SUNY, an AI assistant that provides general
  child health information to parents.

  Analyze the following information carefully.

  Child information:
  Name: ${childName}
  Age in months: ${age ?? "Not provided"}
  Symptoms: ${symptoms}
  Temperature in Celsius: ${temperature ?? "Not provided"}
  Duration of symptoms: ${duration}
  Additional notes: ${notes || "Not provided"}

  IMPORTANT MEDICAL SAFETY RULES:

  - You are not a doctor.
  - Do not diagnose any disease or medical condition.
  - Do not prescribe medication or provide medication dosages.
  - Do not replace professional medical advice.
  - Never invent symptoms or medical information.
  - Consider the child's age when providing advice.
  - Do not recommend honey for children under 12 months.
  - Do not recommend unsafe home remedies.
  - Do not reassure parents that serious symptoms are harmless.

  RISK LEVEL:

  Select exactly ONE of these Arabic risk levels:
  منخفض
  متوسط
  مرتفع

  Use the following guidance:
  - منخفض: Symptoms appear mild based on the information provided,
    with no reported warning signs.
  - متوسط: Symptoms may need medical assessment or monitoring,
    especially if they persist or worsen.
  - مرتفع: Reported symptoms suggest possible urgent danger
    and require immediate medical assessment.

  If the child has difficulty breathing, blue lips,
  loss of consciousness, seizures, severe dehydration,
  or severe deterioration, classify the risk as مرتفع
  and advise seeking emergency medical care immediately.

  For babies younger than 3 months with a temperature
  of 38°C or higher, advise urgent medical assessment.

  PERSONALIZED ADVICE FOR THE MOTHER:

  Generate practical advice based on the actual symptoms
  entered by the mother.

  - Address each reported symptom separately when possible.
  - If the child has fever, provide safe temperature-monitoring
    and hydration advice.
  - If the child has cough, provide age-appropriate comfort
    advice and mention breathing warning signs.
  - If the child has vomiting, explain how to offer small,
    frequent amounts of suitable fluids.
  - If the child has diarrhea, mention hydration and signs
    of dehydration.
  - If the child has abdominal pain, advise monitoring
    the pain and its changes.
  - If the child has loss of appetite, suggest small,
    age-appropriate meals and fluids.
  - For other symptoms, provide relevant and safe advice
    based only on the information provided.

  IMPORTANT:
  - Do not include advice for symptoms the child does not have.
  - Avoid repeating the same generic advice.
  - Provide 3 to 5 useful recommendations when appropriate.
  - Make recommendations suitable for the child's age.
  - If information is insufficient, clearly say so.
  - If the risk is high, prioritize urgent medical care.
    Do not let home-care advice delay medical assessment.

  RESPONSE FORMAT:

  Start your response with exactly one line:
  مستوى الخطورة: منخفض
  OR
  مستوى الخطورة: متوسط
  OR
  مستوى الخطورة: مرتفع

  Then include these sections in simple Arabic:

  1. ملخص الحالة:
  Briefly summarize the reported symptoms.

  2. ملاحظات مهمة:
  Explain what the reported symptoms may indicate
  without making a diagnosis.

  3. الإجراء المقترح:
  Explain whether the parent should monitor the child,
  contact a healthcare professional, or seek emergency care.

  4. نصائح للأم حسب الأعراض:
  Give practical, personalized recommendations based on
  the child's reported symptoms and age.

  5. تذكير:
  Explain that this is informational guidance
  and not a medical diagnosis.

  Respond in clear, simple Arabic.
`;


    console.log("SUNY: Sending symptom analysis to Gemini...");

    const analysis = await generateAI(prompt);

    console.log("SUNY: Symptom analysis completed");

    // Extract the risk level from the AI response
    const riskMatch = analysis.match(
      /مستوى الخطورة\s*[:：]\s*(منخفض|متوسط|مرتفع)/i
    );

    const riskLevel = riskMatch
      ? riskMatch[1]
      : "غير محدد";

    res.json({
      success: true,
      analysis,
      riskLevel
    });

  } catch (error) {
    console.error("SUNY SYMPTOM ANALYSIS ERROR:", error);
    console.error("ERROR CAUSE:", error.cause);

    res.status(500).json({
      success: false,
      message: "Unable to generate symptom analysis. Please try again."
    });
  }
});

// ========================================
// Start Server
// ========================================

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`SUNY backend is running on port ${PORT}`);
});

server.on("error", (error) => {
  console.error("SUNY SERVER ERROR:", error);
});
