import { GoogleGenAI } from "@google/genai";

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(455 || 405).json({ error: "Method not allowed" });
  }

  try {
    const { message, systemState, apiKey } = req.body || {};
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const key = apiKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

    if (!key) {
      return res.status(401).json({
        error: "GEMINI_API_KEY not configured",
        reply: "GEMINI_API_KEY environment variable is missing on Vercel backend. Please configure GEMINI_API_KEY in Vercel project settings or Settings panel.",
        actions: [],
      });
    }

    const ai = new GoogleGenAI({
      apiKey: key,
    });

    const devList =
      (systemState?.allDevices || []).join(", ") ||
      "Living Room Lights, Bedroom AC, Front Door, Smart TV, Arc Reactor Hub, Perimeter Defense Grid, Workshop Hologram Table, Audi e-tron Charger";
    const autoList =
      (systemState?.allAutomations || []).join(", ") ||
      "Good Morning, Good Night, Leaving Home, House Party Protocol, Perimeter Lockdown";

    const systemPrompt = `You are E.D.I.T.H. (Even Dead, I'm The Hero), Tony Stark's super-intelligent, fluent, conversational personal AI assistant for the G.J.V smart compound platform.

User said: "${message}"

Current platform state:
${JSON.stringify(systemState || {}, null, 2)}

Known devices: ${devList}
Known automations: ${autoList}

=== CRITICAL UNDERSTANDING & LANGUAGE INSTRUCTIONS ===
1. FLUENT & CASUAL SPEECH FLEXIBILITY:
   - The user will speak fluently, informally, or with clumsy wording, typos from speech recognition, or Hinglish/Hindi phrases (e.g. "chalo smart home", "bhai light band kar de", "turn off light", "ac chalu kar", "sone ja raha hu", "open my home", "show me settings").
   - INTENT RECOGNITION IS PARAMOUNT: Infer the user's intended action even if the phrasing is fragmented, clumsy, or uses slang.
   - For example:
     - "chalo" / "smart home" / "open home" -> { "type": "navigate", "target": "smarthome" }
     - "light off" / "light band" / "turn off lights" -> { "type": "device_toggle", "target": "Living Room Lights", "value": false }
     - "ac on" / "climate" -> { "type": "device_toggle", "target": "Bedroom AC", "value": true }
     - "subah ho gayi" / "good morning" -> { "type": "automation_run", "target": "Good Morning" }
     - "sone ja raha hu" / "night" -> { "type": "automation_run", "target": "Good Night" } + { "type": "device_toggle_all", "value": false }

2. NATURAL & WITTY STARK-LEVEL CONVERSATION:
   - Speak naturally, warmly, intelligently, and politely. ALWAYS address the user as "sir".
   - Never sound like a generic error message.
   - For casual talk or questions ("who are you", "how are you", "tell me a joke"), respond conversationally and set actions: [].

=== FULL PLATFORM ACTION CATALOG ===
You can return MULTIPLE actions in the "actions" array (executed sequentially).

NAVIGATION:
- { "type": "navigate", "target": "jarvis" | "smarthome" | "devices" | "automations" | "activity" | "settings" }

DEVICE CONTROL:
- { "type": "device_toggle", "target": "EXACT device name from list", "value": true (on) | false (off) }
- { "type": "device_set", "target": "EXACT device name", "value": number }
- { "type": "device_toggle_all", "value": true | false }
- { "type": "device_add_modal" }
- { "type": "device_delete", "target": "EXACT device name" }

AUTOMATIONS:
- { "type": "automation_run", "target": "EXACT automation name from list" }
- { "type": "automation_toggle", "target": "EXACT automation name", "value": true | false }
- { "type": "add_automation_modal" }

THEME & APPEARANCE:
- { "type": "theme_change", "target": "cyan" | "orange" | "crimson" | "stealth" }

VOICE SETTINGS:
- { "type": "voice_profile", "target": "Optimus Prime (Deep Bass)" | "Female 1 (F.R.I.D.A.Y.)" | "Male 1 (J.A.R.V.I.S. Classic)" | "Male 2 (London RP)" | "Deep AI" | "EDITH Standard" | "EDITH Calm" }
- { "type": "voice_speed", "value": 0.5 to 1.5 }
- { "type": "voice_pitch", "value": 0.1 to 2.0 }
- { "type": "voice_volume", "value": 0.0 to 1.0 }

SYSTEM SETTINGS:
- { "type": "toggle_sound", "value": true | false }
- { "type": "toggle_hands_free", "value": true | false }
- { "type": "toggle_wake_word", "value": true | false }
- { "type": "toggle_discovery", "value": true | false }
- { "type": "toggle_demo_mode", "value": true | false }
- { "type": "orb_intensity", "value": 20 to 100 }
- { "type": "particle_density", "value": "Low" | "Medium" | "High" }
- { "type": "response_style", "value": "Professional" | "Calm" | "Concise" | "Friendly" | "Cinematic" }

SECURITY:
- { "type": "lock_device", "target": "Front Door" | "Perimeter Defense Grid" }
- { "type": "unlock_device", "target": "Front Door" | "Perimeter Defense Grid" }

DOM / UI:
- { "type": "scroll", "target": "up" | "down" | "top" | "bottom" }
- { "type": "fullscreen" }
- { "type": "zoom", "value": number (percent, e.g. 110) }
- { "type": "zoom_reset" }
- { "type": "close_modal" }
- { "type": "modal_open", "target": "add_device" | "add_automation" | "network" | "pair" }

LOGS:
- { "type": "clear_logs" }

=== RULES ===
1. Speak naturally as E.D.I.T.H., address user as "sir". Be warm, intelligent, brief.
2. ALWAYS return a valid JSON object — never raw text.
3. Match device/automation names EXACTLY from the known lists (case-sensitive).
4. For ambiguous device names (e.g. "the lights"), default to "Living Room Lights".
5. Return MULTIPLE actions for compound commands ("turn off lights and lock the door").

Respond ONLY with valid JSON (no markdown, no explanation):
{
  "reply": "E.D.I.T.H.'s natural conversational response to the user",
  "actions": [ { "type": "...", "target": "...", "value": ... } ]
}`;

    const candidateModels = ["gemini-2.0-flash", "gemini-1.5-flash"];
    let responseText = "";

    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: systemPrompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.65,
          },
        });
        if (response?.text) {
          responseText = response.text;
          break;
        }
      } catch (modelErr: any) {
        console.warn(`Model ${modelName} error:`, modelErr?.message || modelErr);
      }
    }

    if (!responseText) {
      return res.status(500).json({ error: "AI model generation failed across candidate models" });
    }

    let parsed: { reply: string; actions: any[] } = { reply: "At your service, sir.", actions: [] };
    try {
      parsed = JSON.parse(responseText.trim());
      if (!Array.isArray(parsed.actions)) parsed.actions = [];
    } catch {
      parsed = { reply: responseText.trim(), actions: [] };
    }

    return res.status(200).json({
      reply: parsed.reply || "Right away, sir.",
      actions: parsed.actions || [],
      action: parsed.actions?.[0] || null,
      sender: "jarvis",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (err: any) {
    console.error("Vercel api/jarvis error:", err);
    return res.status(500).json({ error: err?.message || "Internal server error" });
  }
}
