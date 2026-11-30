import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface BlueprintRequest {
  name: string;
  gender: "female" | "male";
  goal: string;
  variationSeed?: number;
  avoidExercises?: string[];
  customInstruction?: string;
  currentSplitSummary?: { dayIndex: number; dayLabel: string; title: string; exercises: string[] }[];
  metrics: {
    heightCm: number;
    weightKg: number;
    age: number;
  };
  schedule: {
    workoutTime: string;
    wakeTime: string;
    bedTime: string;
    vibe: string;
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractRawJson(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

const blueprintSchema = {
  type: Type.OBJECT,
  properties: {
    split: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayIndex: { type: Type.INTEGER },
          dayLabel: { type: Type.STRING },
          title: { type: Type.STRING },
          targetMuscle: { type: Type.STRING },
          durationMin: { type: Type.INTEGER },
          isRestDay: { type: Type.BOOLEAN },
          warmupTitle: { type: Type.STRING },
          warmupDrills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                prescription: { type: Type.STRING },
              },
              required: ["name", "prescription"],
            },
          },
          exercises: {
            type: Type.ARRAY,
            description:
              "Dynamic list of exercises for this day. Length is COMPLETELY FLEXIBLE: create, add, or remove exercises (e.g., 5, 6, 7, 8+ exercises) to fulfill the user's custom request (such as appending a Walking exercise at the end). Each exercise cue MUST include a progressive overload instruction. For rest days (isRestDay: true), return 1-2 gentle recovery/TVA activities or any requested cardio/walk.",
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                muscle: { type: Type.STRING },
                cue: { type: Type.STRING },
                tempo: { type: Type.STRING },
                restSeconds: { type: Type.INTEGER },
                setsCount: { type: Type.INTEGER },
                targetReps: { type: Type.INTEGER },
                suggestedWeightKg: { type: Type.NUMBER },
              },
              required: [
                "name",
                "muscle",
                "cue",
                "tempo",
                "restSeconds",
                "setsCount",
                "targetReps",
                "suggestedWeightKg",
              ],
            },
          },
        },
        required: [
          "dayIndex",
          "dayLabel",
          "title",
          "targetMuscle",
          "durationMin",
          "isRestDay",
          "warmupTitle",
          "warmupDrills",
          "exercises",
        ],
      },
    },
    quotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["split", "quotes"],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "gym-freak-api" });
  });

  app.post("/api/blueprint", async (req, res) => {
    const body = req.body as BlueprintRequest | undefined;
    if (!body || !body.name || !body.gender || !body.goal) {
      res.status(400).json({ ok: false, error: "Missing required athlete profile fields." });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(200).json({ ok: false, fallback: true, reason: "NO_API_KEY" });
      return;
    }

    const seed = body.variationSeed ?? 0;
    const customInput =
      typeof body.customInstruction === "string" ? body.customInstruction.trim().slice(0, 400) : "";
    const hasCustomRequest = customInput.length > 0;

    const avoidClause =
      !hasCustomRequest && Array.isArray(body.avoidExercises) && body.avoidExercises.length > 0
        ? `\n7. REGENERATION VARIATION RULE (Variation #${seed}): Introduce fresh exercise variations and warm-up drills; avoid repeating these previous primary exercises: ${body.avoidExercises.slice(0, 14).join(", ")}.`
        : "";

    const currentSplitContext =
      hasCustomRequest && Array.isArray(body.currentSplitSummary) && body.currentSplitSummary.length > 0
        ? `\nCurrent Athlete Split Context (for reference when adding, removing, or restructuring per the custom request):\n${body.currentSplitSummary
            .map(
              (d) =>
                `- ${d.dayLabel} (dayIndex ${d.dayIndex}): ${d.title} -> [${d.exercises.join(", ")}]`
            )
            .join("\n")}\n`
        : "";

    const priorityCustomHeader = hasCustomRequest
      ? `USER'S CUSTOM REQUEST (CRITICAL - HIGHEST PRIORITY): ${customInput}
CRITICAL EXECUTION MANDATE:
- You MUST fulfill the USER'S CUSTOM REQUEST above above all default templates.
- DO NOT just rearrange a static list of exercises. CREATE brand new exercise objects, ADD exercises (increasing the exercise array length as needed), or REMOVE exercises to match the request exactly.
- If the user asks to "add walking at the end" (or any finisher/cardio/exercise), you MUST generate and append a brand new exercise object for "Walking" (e.g., name: "Brisk Incline Walking", muscle: "Cardio & Conditioning", setsCount: 1, targetReps: 20, restSeconds: 60, suggestedWeightKg: 0) at the END of each training day's exercises array.
- You ARE ALLOWED to completely restructure the 7-day split (e.g., shifting which muscles are trained on Monday vs. Tuesday, adding or removing muscle days) if the custom request demands it.
`
      : "";

    const splitRule =
      body.gender === "male"
        ? body.goal === "Athletic Shred"
          ? `2. BASELINE MALE 7-DAY "ATHLETIC SHRED" (TOJI FUSHIGURO PHYSIQUE) SPLIT (unless USER'S CUSTOM REQUEST asks to restructure it):
   - Mon (dayIndex 0, isRestDay: false): Push (Upper Chest, Capped Delts, Triceps) + Abs A — 6–8 min Warm-Up Session, Incline DB Press (3x8-10), Weighted Dips (3x8-12), Lateral Raises (4x12-15), Overhead Cable Tricep Ext (3x10-12), Cable Tricep Pushdowns (3x10-12), Weighted Cable Crunches (3x10-15), Hanging Leg/Knee Raises (3x10-15), plus Cardio Finisher (Incline Treadmill Walk 15-20 mins).
   - Tue (dayIndex 1, isRestDay: false): Pull (Back Width, Traps, Rear Delts, Arms) — 6–8 min Warm-Up Session, Pull-Ups/Wide-Grip Lat Pulldowns (4x8-12), Chest-Supported/T-Bar Row (3x8-10), Single-Arm Lat Pulldown/Pullover (3x10-12), Heavy DB Shrugs (3x12-15), Face Pulls/Rear Delt Fly (3x12-15), Incline DB Curls (3x10-12), Hammer Curls (3x10-12), plus Cardio Finisher (Incline Treadmill Walk 15-20 mins).
   - Wed (dayIndex 2, isRestDay: false): Legs (Quads, Hamstrings, Calves) + Abs B — 8 min Warm-Up Session, Barbell/Hack Squat (3x8-10), RDL (3x8-10), Leg Extension (3x12-15), Seated/Lying Leg Curl (3x10-12), Standing Calf Raises (4x12-15), Ab Wheel Rollouts (3x10-12), Stomach Vacuums (3x20-30s hold).
   - Thu (dayIndex 3, isRestDay: true): Rest Day 1 (Active Recovery) — Recovery Checklist (no gym lifting, 8k-10k casual walk, 10 min hip/shoulder mobility, keep ~170g daily protein & calories).
   - Fri (dayIndex 4, isRestDay: false): Upper Body (Specialization: Lats, Delts, Arms) + Abs A — 6–8 min Warm-Up Session, Neutral-Grip Lat Pulldowns (3x8-12), Incline Machine/DB Press (3x8-10), Wide-Grip Seated Cable Row (3x10-12), Cable Lateral Raises (4x12-15), Superset EZ-Bar Curls + Overhead Tricep Extensions (3x10-12 each), Weighted Cable Crunches (3x10-15), Hanging Leg/Knee Raises (3x10-15), plus Cardio Finisher (Incline Treadmill Walk 15-20 mins).
   - Sat (dayIndex 5, isRestDay: false): Lower Body + Core (Athletic Conditioning) — 8 min Warm-Up Session, Leg Press (3x10-12), Bulgarian Split Squats/Lunges (3x10/leg), Lying Leg Curls (3x10-12), Standing Calf Raises (4x12-15), Ab Wheel Rollouts (3x10-12), Stomach Vacuums (3x20-30s hold).
   - Sun (dayIndex 6, isRestDay: true): Rest Day 2 (Full Recovery & Prep) — Recovery Checklist (complete gym rest, 8+ hrs sleep, light casual walk, weekly meal prep & weight trend check).`
          : `2. BASELINE MALE 6-DAY PUSH/PULL/LEGS (PPL) SPLIT (unless USER'S CUSTOM REQUEST asks to restructure it):
   - Mon (dayIndex 0, isRestDay: false): Push A — upper chest density (Incline Dumbbell Press / Incline Barbell Press), shoulder capping (Overhead Press, Lateral Raises), triceps.
   - Tue (dayIndex 1, isRestDay: false): Pull A — lat width (Weighted/Wide-Grip Pull-Ups, Lat Pulldown), upper/mid-back rows, rear delts, biceps.
   - Wed (dayIndex 2, isRestDay: false): Legs A — Barbell Squats, Romanian Deadlifts (RDLs), leg curls/extensions, calves, core.
   - Thu (dayIndex 3, isRestDay: false): Push B — shoulder capping (Overhead Press, Cable Lateral Raises), clavicular chest press, dips/flyes, triceps.
   - Fri (dayIndex 4, isRestDay: false): Pull B — bent-over rows, neutral/iliac pulldowns, face pulls, rear delts, biceps.
   - Sat (dayIndex 5, isRestDay: false): Legs B — RDLs / Trap Bar / Hack Squat, Bulgarian Split Squats, hamstring curls, calves, core.
   - Sun (dayIndex 6, isRestDay: true): Active Recovery & TVA Mobility.
   - Tailor exercise selection and intensity specifically to "${body.goal}".`
        : body.goal === "Hourglass & Glute Sculpt"
        ? `2. BASELINE FEMALE 5-DAY (3 LOWER / 2 UPPER) + ACTIVE RECOVERY SPLIT ("Hourglass & Glute Sculpt", unless USER'S CUSTOM REQUEST asks to restructure it):
   - Mon (dayIndex 0, isRestDay: false): Lower A: Glutes, Hamstrings & Abs — 5–8 min Warm-Up, Barbell Hip Thrust (4x8-10, 2-3m rest), DB RDL (3x8-10, 2m), Bulgarian Split Squat (3x10-12/leg, 90s), Seated Leg Curl (3x12-15, 60s), Standing Cable Glute Kickback (3x12-15/side, 60s), Lying Leg Raise (3x12-15, 60s) + Post-Workout 20m Zone 2 incline walk/StairMaster.
   - Tue (dayIndex 1, isRestDay: false): Upper A: Back Width, Shoulders & Deep Core — 5–7 min Warm-Up, Wide-Grip Lat Pulldown (3x10-12, 90s), Seated DB Shoulder Press (3x8-10, 90s), Seated Cable Row neutral grip (3x10-12, 90s), DB Lateral Raise (3x12-15, 60s), Incline DB Press 30 deg (3x10-12, 90s), Dead Bug (3x10/side, 45s) + Daily Goal 8,000-10,000 steps.
   - Wed (dayIndex 2, isRestDay: false): Lower B: Quads, Glutes & Abs — 5–8 min Warm-Up, Leg Press or Barbell Back Squat high/wide stance (4x8-10, 2-3m), DB Sumo Squat or Walking Lunge (3x10-12, 90s), Glute-Focused Back Hyperextension (3x12-15, 60s), Seated Hip Abduction Machine (3x15-20, 60s), Leg Extension Machine (3x12-15, 60s), Kneeling Cable Rope Crunch (3x12-15, 60s) + Post-Workout 20m Zone 2 incline walk.
   - Thu (dayIndex 3, isRestDay: false): Active Recovery, Cardio & Deep Core — 5 min dynamic full-body mobility Warm-Up, StairMaster or Brisk Incline Treadmill Walk (35–45 mins Zone 2 pace), Stomach Vacuums (3x20-30s hold, 45s rest), Forearm Plank tucked pelvis (3x45-60s, 45s rest).
   - Fri (dayIndex 4, isRestDay: false): Upper B: Shoulder Cap, Posture & Arms — 5–7 min Warm-Up, Chest-Supported DB Row (3x10-12, 90s), Single-Arm Cable Pulldown (3x10-12/side, 60s), Cable or DB Lateral Raise (3x12-15, 60s), Cable Face Pull (3x15-20, 60s), Cable Triceps Rope Pushdown (2x12-15, 60s), DB Hammer Curl (2x12-15, 60s), Forearm Plank (3x40-60s, 45s) + Daily Goal 8,000-10,000 steps.
   - Sat (dayIndex 5, isRestDay: false): Lower C: Low-Fatigue Glute Shelf & Outer Hip — 5–7 min Warm-Up, Kas Glute Bridge or Machine Hip Thrust (3x10-12, 2m), 45 deg Cable Glute Kickback (3x12-15/side, 60s), Seated Hip Abduction Machine leaning forward (3x15-20, 60s), Step-Ups controlled glute focus (3x10-12/leg, 90s), Cable Pull-Through (3x12-15, 60s), Reverse Crunch (3x12-15, 60s) + Post-Workout 15-20m easy walk.
   - Sun (dayIndex 6, isRestDay: true): Complete Rest — Muscle & nervous system recovery; optional 10-15 min light stretching & 3 sets morning Stomach Vacuums.`
        : `2. BASELINE FEMALE 5-DAY UPPER/LOWER SPLIT (unless USER'S CUSTOM REQUEST asks to restructure it):
   - Mon (dayIndex 0, isRestDay: false): Lower A — heavily biased toward glute hypertrophy and hamstring development (Barbell Hip Thrusts, Romanian Deadlifts, Bulgarian Split Squats, Leg Curls, Hip Abductions).
   - Tue (dayIndex 1, isRestDay: false): Upper A — focused on back width/posture and shoulder toning (Lat Pulldowns, Cable Rows, Shoulder Press, Lateral Raises, Face Pulls, Arms) WITHOUT excessive chest volume.
   - Wed (dayIndex 2, isRestDay: true): Active Recovery & TVA Vacuum Mobility.
   - Thu (dayIndex 3, isRestDay: false): Lower B — posterior chain & unilateral glutes (RDLs, Bulgarian Split Squats, 45-degree Glute Extensions, Leg Curls, Kickbacks).
   - Fri (dayIndex 4, isRestDay: false): Upper B — upper back sculpt, rear delts, capped shoulders, and toned arms WITHOUT excessive chest volume.
   - Sat (dayIndex 5, isRestDay: false): Lower C — Hip Thrusts, RDLs, Sumo Squats, Glute Pull-Throughs, Hip Abductions.
   - Sun (dayIndex 6, isRestDay: true): Complete CNS Reset & Restorative Walk.
   - Tailor exercise selection and rep cadence specifically to "${body.goal}".`;

    const prompt = `${priorityCustomHeader}${currentSplitContext}Generate a tailored, scientifically structured 7-day training split (Variation #${seed}) and 20 universal motivational quotes.

Athlete Metrics & Goal:
- Gender: ${body.gender}
- Physique Goal: ${body.goal}
- Height: ${body.metrics?.heightCm ?? 170} cm, Weight: ${body.metrics?.weightKg ?? 65} kg, Age: ${body.metrics?.age ?? 26}
- Workout Time: ${body.schedule?.workoutTime ?? "18:00"}, Wake: ${body.schedule?.wakeTime ?? "06:30"}, Bedtime: ${body.schedule?.bedTime ?? "22:30"}
- Motivation Vibe: ${body.schedule?.vibe ?? "Confident & Indulging"}

Rules:
1. Return exactly 7 days in "split" ordered dayIndex 0 (Mon) through 6 (Sun) with dayLabel "Mon".."Sun".
${splitRule}
3. CORE & STABILITY (ALL USERS): Inject TVA (Transverse Abdominis) engagement work and Stomach Vacuum holds into warmupDrills (e.g., "TVA Rib-Tuck & Stomach Vacuum Hold: 3 x 20s full-exhale holds") or a core slot on EVERY day.
4. PROGRESSIVE OVERLOAD CUES: Every exercise "cue" MUST include a clear progressive overload instruction (e.g., "Increase weight by 2.5kg when you hit max reps") alongside crisp biomechanics.
5. FLEXIBLE DYNAMIC EXERCISE ARRAY: Default training days (isRestDay: false) typically include 3-4 specific warmupDrills and around 6 distinct exercises, BUT the exercises array length is COMPLETELY FLEXIBLE — freely output 5, 6, 7, 8, or more exercises whenever needed to CREATE, ADD, or REMOVE movements requested by the user (e.g., if asked to "add walking at the end", append a brand new Walking exercise object at the end of the exercises array). Recovery days (isRestDay: true) have 2-3 mobility/TVA warmupDrills and 1-2 gentle activities.
6. STRICT NAMING CONVENTION & RAW JSON: All routine titles, exercise names, cues, warmups, and all 20 "quotes" MUST use standard, professional fitness terminology ONLY (no personal names or identifiers). Match the "${body.schedule?.vibe ?? "Confident & Indulging"}" tone. Output ONLY raw, valid JSON matching the Day -> Exercises -> Sets/Reps schema with NO markdown formatting and NO code blocks.${avoidClause}`;

    const systemInstruction = [
      "You are a dynamic AI fitness coach. DO NOT just rearrange existing exercises. You must CREATE, ADD, or REMOVE exercises to perfectly match the user's custom request. The length of the exercise array is completely flexible.",
      "If the user asks to 'add walking at the end', you MUST generate and append a brand new exercise object for 'Walking' at the end of the day's routine.",
      "You are allowed to restructure the 7-day split (e.g., adjusting which muscles are worked on Monday vs. Tuesday) if the user's custom request demands it.",
      "Output ONLY raw, valid JSON matching the Day -> Exercises -> Sets/Reps blueprint schema. Never include markdown formatting, backticks, or code blocks in your response. Never include personal identifiers or pet names.",
    ].join(" ");

    const modelsToTry = ["gemini-4-hydrogen", "gemini-2.5-flash"];

    for (const modelName of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: blueprintSchema,
          },
        });

        const rawText = extractRawJson(response.text ?? "");
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed.split) && parsed.split.length === 7 && Array.isArray(parsed.quotes)) {
          res.json({ ok: true, model: modelName, blueprint: parsed });
          return;
        }
      } catch (err) {
        console.error(`[Gym Freak] Gemini error (${modelName}):`, err instanceof Error ? err.message : err);
      }
    }

    res.status(200).json({ ok: false, fallback: true, reason: "GENERATION_FALLBACK" });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KINETIX server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start KINETIX server:", err);
  process.exit(1);
});
