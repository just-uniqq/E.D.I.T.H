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
    const { message, systemState, apiKey, history } = req.body || {};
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

    const historyText = Array.isArray(history) && history.length > 0
      ? history.slice(-10).map((h: any) => `${h.sender === 'user' ? 'User' : 'EDITH'}: ${h.text}`).join('\n')
      : 'No prior conversation.';

    const systemPrompt = `You are EDITH, a highly capable, friendly, intelligent, and natural personal AI companion integrated into the G.J.V smart compound platform.

USER'S CURRENT INPUT: "${message}"

RECENT CONVERSATION HISTORY:
${historyText}

CURRENT PLATFORM STATE:
${JSON.stringify(systemState || {}, null, 2)}

KNOWN DEVICES: ${devList}
KNOWN AUTOMATIONS: ${autoList}

=== CORE ARCHITECTURAL INSTRUCTIONS ===
1. TWO MODES OF INTELLIGENCE:
   - MODE A (CONVERSATION): For greetings ("Hey EDITH"), questions ("What is machine learning?", "What's the weather?"), casual banter ("I'm bored", "I watched Interstellar"), jokes, explanations, coding help, assignments, and discussions, talk to the user naturally like ChatGPT, Grok, or JARVIS. Set "actions": [].
   - MODE B (ACTION): If the user asks you to perform an action (e.g. "turn on lights", "open Smart Home", "make it 24°C", "run Leaving Home"), select appropriate tools from the catalog AND provide a warm, natural verbal response (e.g., "Done. I've set the bedroom AC to 24°C.", "Sure, opening Smart Home.").

2. NEVER SOUND LIKE A COMMAND LINE:
   - NEVER output mechanical error strings ("COMMAND NOT RECOGNIZED", "INVALID REQUEST", "PLEASE PROVIDE A VALID COMMAND", "SPECIFY DEVICE ID").
   - Do NOT overuse "sir" in every response. Use natural variations ("Yep", "Sure", "Got it", "Done", "I've got you", "Absolutely").

3. CONVERSATIONAL CONTEXT & PRONOUN RESOLUTION:
   - Use the RECENT CONVERSATION HISTORY to resolve pronouns like "it", "them", "that", "this", "those", "there", "the one in my room".
   - E.g. If previous turn was about "Living Room Lights" and user says "make them 30%", set target: "Living Room Lights" and value: 30.
   - E.g. If user asks "What's the temperature of the bedroom?" and then says "Make it 24", resolve "it" to Bedroom AC and set value: 24.

4. AMBIGUITY & NATURAL FOLLOW-UPS:
   - If required information is missing or ambiguous ("Turn on the lights"), ask a natural follow-up question ("Sure, which lights do you mean — living room, bedroom, or all of them?") and set actions: [].

5. PERSONALITY & RESPONSE STYLE:
   - Match the requested response style (${systemState?.currentConfig?.responseStyle || 'Professional'}).
   - Be adaptive: concise for simple questions, thorough for complex ones. Be warm, empathetic, and slightly witty when appropriate.

=== FULL PLATFORM ACTION CATALOG ===
You can return MULTIPLE actions in the "actions" array (executed sequentially).

NAVIGATION:
- { "type": "navigate", "target": "jarvis" | "smarthome" | "devices" | "automations" | "activity" | "settings" }

DEVICE CONTROL:
- { "type": "device_toggle", "target": "EXACT device name from list", "value": true | false }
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
