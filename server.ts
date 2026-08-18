import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

import os from "os";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

async function startServer() {
  const app = express();

  app.use(express.json());

  // Real network info endpoint
  app.get("/api/network-info", async (req, res) => {
    try {
      let ssid = "Unknown Network";
      let signal = "Unknown";
      let signalPct = 0;
      let bssid = "";
      let radioType = "";
      let authentication = "";
      let channel = "";

      if (process.platform === "win32") {
        try {
          const { stdout } = await execAsync("netsh wlan show interfaces", { timeout: 4000 });
          const lines = stdout.split("\n").map((l) => l.trim());
          for (const line of lines) {
            if (/^SSID\s*:/i.test(line) && !/^BSSID/i.test(line)) {
              ssid = line.split(":").slice(1).join(":").trim();
            }
            if (/^Signal\s*:/i.test(line)) {
              signal = line.split(":").slice(1).join(":").trim();
              signalPct = parseInt(signal, 10) || 0;
            }
            if (/^BSSID\s*:/i.test(line)) {
              bssid = line.split(":").slice(1).join(":").trim();
            }
            if (/^Radio type\s*:/i.test(line)) {
              radioType = line.split(":").slice(1).join(":").trim();
            }
            if (/^Authentication\s*:/i.test(line)) {
              authentication = line.split(":").slice(1).join(":").trim();
            }
            if (/^Channel\s*:/i.test(line)) {
              channel = line.split(":").slice(1).join(":").trim();
            }
          }
        } catch { /* netsh not available */ }
      } else if (process.platform === "darwin") {
        try {
          const { stdout } = await execAsync(
            "/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport -I",
            { timeout: 4000 }
          );
          const lines = stdout.split("\n").map((l) => l.trim());
          for (const line of lines) {
            if (/^SSID:/i.test(line)) ssid = line.split(":").slice(1).join(":").trim();
            if (/^agrCtlRSSI:/i.test(line)) {
              const rssi = parseInt(line.split(":")[1], 10);
              signalPct = Math.min(100, Math.max(0, 100 + rssi * 2));
              signal = `${signalPct}%`;
            }
          }
        } catch { /* ignore */ }
      } else {
        try {
          const { stdout: ssidOut } = await execAsync("iwgetid -r", { timeout: 3000 });
          ssid = ssidOut.trim() || "Unknown";
          const { stdout: sigOut } = await execAsync(
            "awk 'NR==3{print $3}' /proc/net/wireless", { timeout: 3000 }
          );
          const rawSig = parseFloat(sigOut);
          signalPct = isNaN(rawSig) ? 0 : Math.min(100, Math.round((rawSig / 70) * 100));
          signal = `${signalPct}%`;
        } catch { /* ignore */ }
      }

      const ifaces = os.networkInterfaces();
      const ipList: { name: string; address: string; family: string }[] = [];
      for (const [name, addrs] of Object.entries(ifaces)) {
        for (const addr of addrs || []) {
          if (!addr.internal) {
            ipList.push({ name, address: addr.address, family: addr.family });
          }
        }
      }

      const ipv4 = ipList.find((i) => i.family === "IPv4")?.address || "N/A";

      let quality = "Unknown";
      if (signalPct >= 80) quality = "Optimal";
      else if (signalPct >= 60) quality = "Good";
      else if (signalPct >= 40) quality = "Fair";
      else if (signalPct > 0) quality = "Weak";

      return res.json({
        ssid, signal, signalPct, quality, bssid, radioType, authentication, channel,
        ipv4, hostname: os.hostname(), platform: process.platform,
      });
    } catch (err) {
      console.error("network-info error:", err);
      return res.status(500).json({ error: "Could not fetch network info" });
    }
  });

  // ── NEW: Real Bluetooth device scan endpoint ──────────────────────────────
  app.get("/api/bluetooth-devices", async (req, res) => {
    try {
      const devices: { id: string; name: string; address: string; status: string; type: string; battery?: number }[] = [];

      if (process.platform === "win32") {
        // Use PowerShell to get all Bluetooth devices paired/connected on Windows
        try {
          const psCmd = `powershell -NoProfile -Command "Get-PnpDevice -Class Bluetooth | Where-Object { $_.Status -ne 'Unknown' } | Select-Object FriendlyName, Status, DeviceID | ConvertTo-Json -Compress"`;
          const { stdout } = await execAsync(psCmd, { timeout: 8000 });
          if (stdout && stdout.trim()) {
            let parsed: any = null;
            try { parsed = JSON.parse(stdout.trim()); } catch { /* not valid json */ }
            if (parsed) {
              const arr = Array.isArray(parsed) ? parsed : [parsed];
              for (const dev of arr) {
                if (!dev.FriendlyName) continue;
                const name = (dev.FriendlyName as string).trim();
                const devId = (dev.DeviceID as string || '').trim();
                const rawStatus = (dev.Status as string || '').toLowerCase();
                const status = rawStatus === 'ok' ? 'Connected' : rawStatus === 'degraded' ? 'Paired' : 'Available';

                // Extract MAC address-like portion from DeviceID if present
                const macMatch = devId.match(/([0-9A-Fa-f]{2}[_&][0-9A-Fa-f]{2}[_&][0-9A-Fa-f]{2})/);
                const address = macMatch ? macMatch[0].replace(/_/g, ':') : '';

                // Guess type from name
                let type = 'Peripheral';
                const nl = name.toLowerCase();
                if (nl.includes('headphone') || nl.includes('headset') || nl.includes('earphone') || nl.includes('airpod') || nl.includes('buds')) type = 'Audio';
                else if (nl.includes('mouse')) type = 'Mouse';
                else if (nl.includes('keyboard')) type = 'Keyboard';
                else if (nl.includes('phone') || nl.includes('iphone') || nl.includes('samsung') || nl.includes('android')) type = 'Phone';
                else if (nl.includes('speaker') || nl.includes('soundbar')) type = 'Speaker';
                else if (nl.includes('watch')) type = 'Watch';
                else if (nl.includes('controller') || nl.includes('gamepad')) type = 'Controller';

                devices.push({ id: devId, name, address, status, type });
              }
            }
          }
        } catch (psErr: any) {
          console.warn('PowerShell Bluetooth scan failed:', psErr?.message);
        }

        // Also try netsh for Bluetooth radio info
        if (devices.length === 0) {
          try {
            const { stdout } = await execAsync('netsh bluetooth show device', { timeout: 4000 });
            // Parse basic netsh output
            const lines = stdout.split('\n');
            let currentName = '';
            for (const line of lines) {
              const nameLine = line.match(/Name\s*:\s*(.+)/i);
              const statusLine = line.match(/Status\s*:\s*(.+)/i);
              if (nameLine) currentName = nameLine[1].trim();
              if (statusLine && currentName) {
                const rawSt = statusLine[1].trim().toLowerCase();
                devices.push({
                  id: `bt-${currentName.replace(/\s+/g, '-').toLowerCase()}`,
                  name: currentName,
                  address: '',
                  status: rawSt.includes('connect') ? 'Connected' : 'Paired',
                  type: 'Peripheral',
                });
                currentName = '';
              }
            }
          } catch { /* ignore */ }
        }
      } else if (process.platform === "darwin") {
        // macOS: use system_profiler
        try {
          const { stdout } = await execAsync("system_profiler SPBluetoothDataType -json", { timeout: 6000 });
          const data = JSON.parse(stdout);
          const btData = data?.SPBluetoothDataType?.[0];
          const connected = btData?.device_connected || [];
          const notConnected = btData?.device_not_connected || [];

          for (const dev of connected) {
            const name = Object.keys(dev)[0];
            const info = dev[name] || {};
            devices.push({
              id: `bt-${name}`,
              name,
              address: info.device_address || '',
              status: 'Connected',
              type: 'Peripheral',
            });
          }
          for (const dev of notConnected) {
            const name = Object.keys(dev)[0];
            const info = dev[name] || {};
            devices.push({
              id: `bt-${name}`,
              name,
              address: info.device_address || '',
              status: 'Paired',
              type: 'Peripheral',
            });
          }
        } catch { /* ignore */ }
      } else {
        // Linux: use bluetoothctl
        try {
          const { stdout } = await execAsync("bluetoothctl devices", { timeout: 4000 });
          for (const line of stdout.split('\n')) {
            const m = line.match(/Device\s+([0-9A-F:]+)\s+(.+)/i);
            if (m) {
              devices.push({ id: m[1], name: m[2].trim(), address: m[1], status: 'Paired', type: 'Peripheral' });
            }
          }
        } catch { /* ignore */ }
      }

      return res.json({ devices, platform: process.platform });
    } catch (err) {
      console.error("bluetooth-devices error:", err);
      return res.status(500).json({ devices: [], error: "Could not scan Bluetooth" });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", assistant: "E.D.I.T.H. // G.J.V Environment" });
  });

  // E.D.I.T.H. AI Chat & Command Processing — Full Platform Control
  app.post("/api/jarvis", async (req, res) => {
    try {
      const { message, systemState } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      const ai = getGenAI();

      if (!ai) {
        // Offline heuristic fallback
        const local = resolveLocalIntent(message, systemState);
        return res.json({
          reply: local.reply,
          actions: local.actions,
          sender: "jarvis",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }

      // Build the device/automation list context
      const devList = (systemState?.allDevices || []).join(', ') || 'Living Room Lights, Bedroom AC, Front Door, Smart TV, Arc Reactor Hub, Perimeter Defense Grid, Workshop Hologram Table, Audi e-tron Charger';
      const autoList = (systemState?.allAutomations || []).join(', ') || 'Good Morning, Good Night, Leaving Home, House Party Protocol, Perimeter Lockdown';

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
You can return MULTIPLE actions in the "actions" array (executed in order).

NAVIGATION:
- { "type": "navigate", "target": "jarvis" | "smarthome" | "devices" | "automations" | "activity" | "settings" }

DEVICE CONTROL:
- { "type": "device_toggle", "target": "EXACT device name from list", "value": true (on) | false (off) }
- { "type": "device_set", "target": "EXACT device name", "value": number }
  → Use for brightness %, temperature °C, charge level, etc.
- { "type": "device_toggle_all", "value": true | false }
  → Turns ALL devices on or off
- { "type": "device_add_modal" }
  → Opens the "Add Device" modal
- { "type": "device_delete", "target": "EXACT device name" }
  → Removes a device from the registry

AUTOMATIONS:
- { "type": "automation_run", "target": "EXACT automation name from list" }
- { "type": "automation_toggle", "target": "EXACT automation name", "value": true | false }
- { "type": "add_automation_modal" }
  → Opens the "Add Automation" modal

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
- { "type": "assistant_name", "value": "new name string" }
- { "type": "wake_word", "value": "new wake word string" }
- { "type": "network_modal" }
- { "type": "pair_modal" }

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

=== NATURAL LANGUAGE EXAMPLES ===
"make it brighter" → device_set brightness up
"crank up the ac" → device_set temperature higher
"turn everything off" → device_toggle_all false
"switch to red theme" → theme_change crimson
"make you sound like friday" → voice_profile Female 1 (F.R.I.D.A.Y.)
"speak slower" → voice_speed 0.65
"go to settings" → navigate settings
"I'm leaving" → automation_run Leaving Home
"lock everything up" → lock_device + automation_run if relevant
"remove the smart tv" → device_delete Smart TV
"disable wake word" → toggle_wake_word false
"what's the status of my devices?" → navigate devices (and describe in reply)
"make yourself sound deeper" → voice_pitch lower value

=== RULES ===
1. Speak naturally as E.D.I.T.H., address user as "sir". Be warm, intelligent, brief.
2. ALWAYS return a valid JSON object — never raw text.
3. Match device/automation names EXACTLY from the known lists (case-sensitive).
4. For ambiguous device names (e.g. "the lights"), default to "Living Room Lights".
5. For questions or conversation with no action needed, set actions to [].
6. Return MULTIPLE actions for compound commands ("turn off lights and lock the door").
7. If the user says something unclear, make your best guess and note it in the reply.

Respond ONLY with valid JSON (no markdown, no explanation):
{
  "reply": "E.D.I.T.H.'s natural conversational response to the user",
  "actions": [ { "type": "...", "target": "...", "value": ... }, ... ]
}`;

      // Call Gemini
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
        const local = resolveLocalIntent(message, systemState);
        return res.json({
          reply: local.reply,
          actions: local.actions,
          sender: "jarvis",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }

      let parsed: { reply: string; actions: any[] } = { reply: "At your service, sir.", actions: [] };
      try {
        parsed = JSON.parse(responseText.trim());
        if (!Array.isArray(parsed.actions)) parsed.actions = [];
      } catch {
        parsed = { reply: responseText.trim(), actions: [] };
      }

      return res.json({
        reply: parsed.reply || "Right away, sir.",
        actions: parsed.actions || [],
        // Legacy compat: also surface first action as "action"
        action: parsed.actions?.[0] || null,
        sender: "jarvis",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err: unknown) {
      console.error("Error in /api/jarvis:", err);
      return res.json({
        reply: "All systems operational, sir. Standing by for your command.",
        actions: [],
        action: null,
        sender: "jarvis",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const initialPort = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  function listenWithFallback(port: number) {
    const server = app.listen(port, "0.0.0.0", () => {
      console.log(`E.D.I.T.H. G.J.V Environment Core Server running on http://localhost:${port}`);
    });

    server.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`Port ${port} in use, retrying on ${port + 1}...`);
        listenWithFallback(port + 1);
      } else {
        console.error('Server error:', err);
      }
    });
  }

  listenWithFallback(initialPort);
}

// ── Local heuristic fallback (when Gemini is unavailable) ─────────────────
function resolveLocalIntent(msg: string, systemState?: any): { reply: string; actions: any[] } {
  const lower = msg
    .toLowerCase()
    .replace(/^\s*(hey|okay|hi|hello)\s*/i, "")
    .replace(/^\s*(edith|edit|edited|edit it|edition|e\.d\.i\.t\.h\.?)\s*/i, "")
    .trim();

  let reply = "";
  const actions: any[] = [];

  // Navigation
  if (lower.includes("setting") || lower.includes("config") || lower.includes("preferences")) {
    reply = "Opening settings interface for you, sir.";
    actions.push({ type: "navigate", target: "settings" });
  } else if (lower.includes("smart home") || lower.includes("home screen") || lower.includes("control panel")) {
    reply = "Navigating to your smart home dashboard, sir.";
    actions.push({ type: "navigate", target: "smarthome" });
  } else if (lower.includes("device") && !lower.includes("add") && !lower.includes("new")) {
    reply = "Opening device management, sir.";
    actions.push({ type: "navigate", target: "devices" });
  } else if (lower.includes("automation") || lower.includes("routine")) {
    reply = "Opening automations and system routines, sir.";
    actions.push({ type: "navigate", target: "automations" });
  } else if (lower.includes("activity") || lower.includes("log") || lower.includes("history")) {
    reply = "Displaying system activity logs, sir.";
    actions.push({ type: "navigate", target: "activity" });
  }
  // Devices
  else if ((lower.includes("turn on") || lower.includes("switch on") || lower.includes("activate")) && lower.includes("all")) {
    reply = "Activating all compound systems, sir.";
    actions.push({ type: "device_toggle_all", value: true });
  } else if ((lower.includes("turn off") || lower.includes("switch off") || lower.includes("deactivate")) && lower.includes("all")) {
    reply = "Powering down all systems, sir.";
    actions.push({ type: "device_toggle_all", value: false });
  } else if (lower.includes("light") && (lower.includes("on") || lower.includes("turn on"))) {
    reply = "Activating lights, sir.";
    actions.push({ type: "device_toggle", target: "Living Room Lights", value: true });
  } else if (lower.includes("light") && (lower.includes("off") || lower.includes("turn off"))) {
    reply = "Dimming the lights, sir.";
    actions.push({ type: "device_toggle", target: "Living Room Lights", value: false });
  } else if ((lower.includes("ac") || lower.includes("climate") || lower.includes("temperature")) && lower.includes("on")) {
    reply = "Activating climate control, sir.";
    actions.push({ type: "device_toggle", target: "Bedroom AC", value: true });
  } else if (lower.includes("lock") && !lower.includes("unlock")) {
    reply = "Securing all access points, sir.";
    actions.push({ type: "lock_device", target: "Front Door" });
  } else if (lower.includes("unlock") || lower.includes("open door")) {
    reply = "Unlock requires security confirmation, sir.";
    actions.push({ type: "unlock_device", target: "Front Door" });
  }
  // Automations
  else if (lower.includes("morning") || lower.includes("wake up") || lower.includes("good morning")) {
    reply = "Good morning, sir. Executing morning protocol.";
    actions.push({ type: "automation_run", target: "Good Morning" });
  } else if (lower.includes("night") || lower.includes("sleep") || lower.includes("good night")) {
    reply = "Good night, sir. Securing the compound.";
    actions.push({ type: "automation_run", target: "Good Night" });
  } else if (lower.includes("leaving") || lower.includes("going out") || lower.includes("away")) {
    reply = "Activating away protocol, sir.";
    actions.push({ type: "automation_run", target: "Leaving Home" });
  } else if (lower.includes("party")) {
    reply = "House Party Protocol engaged, sir.";
    actions.push({ type: "automation_run", target: "House Party Protocol" });
  } else if (lower.includes("lockdown") || lower.includes("intruder") || lower.includes("emergency")) {
    reply = "Initiating perimeter lockdown, sir.";
    actions.push({ type: "automation_run", target: "Perimeter Lockdown" });
  }
  // Theme
  else if (lower.includes("theme") || lower.includes("color") || lower.includes("colour")) {
    let theme = "cyan";
    if (lower.includes("orange") || lower.includes("amber")) theme = "orange";
    else if (lower.includes("red") || lower.includes("crimson")) theme = "crimson";
    else if (lower.includes("stealth") || lower.includes("grey") || lower.includes("gray")) theme = "stealth";
    reply = `Switching to ${theme} theme, sir.`;
    actions.push({ type: "theme_change", target: theme });
  }
  // Settings
  else if (lower.includes("sound") || lower.includes("beep") || lower.includes("audio effect")) {
    const enable = lower.includes("on") || lower.includes("enable") || lower.includes("unmute");
    reply = `Sound effects ${enable ? "enabled" : "disabled"}, sir.`;
    actions.push({ type: "toggle_sound", value: enable });
  } else if (lower.includes("hands free") || lower.includes("hands-free") || lower.includes("continuous")) {
    const enable = !lower.includes("off") && !lower.includes("disable");
    reply = `Hands-free mode ${enable ? "activated" : "deactivated"}, sir.`;
    actions.push({ type: "toggle_hands_free", value: enable });
  } else if (lower.includes("clear log") || lower.includes("wipe log") || lower.includes("delete log")) {
    reply = "All system logs purged, sir.";
    actions.push({ type: "clear_logs" });
  } else if (lower.includes("add device") || lower.includes("new device") || lower.includes("register")) {
    reply = "Opening device registration portal, sir.";
    actions.push({ type: "device_add_modal" });
  } else if (lower.includes("pair") && (lower.includes("device") || lower.includes("bluetooth") || lower.includes("peripheral"))) {
    reply = "Opening peripheral pairing manager, sir.";
    actions.push({ type: "pair_modal" });
  } else if (lower.includes("network") || lower.includes("wifi")) {
    reply = "Opening network configuration panel, sir.";
    actions.push({ type: "network_modal" });
  } else if (lower.includes("fullscreen") || lower.includes("full screen")) {
    reply = "Toggling fullscreen mode, sir.";
    actions.push({ type: "fullscreen" });
  } else if (lower.includes("friday") || lower.includes("female voice")) {
    reply = "Switching to F.R.I.D.A.Y. vocal profile, sir.";
    actions.push({ type: "voice_profile", target: "Female 1 (F.R.I.D.A.Y.)" });
  } else if (lower.includes("jarvis") && lower.includes("voice")) {
    reply = "Switching to classic J.A.R.V.I.S. vocal profile, sir.";
    actions.push({ type: "voice_profile", target: "Male 1 (J.A.R.V.I.S. Classic)" });
  } else if (lower.includes("deep") && lower.includes("voice")) {
    reply = "Activating deep bass vocal profile, sir.";
    actions.push({ type: "voice_profile", target: "Optimus Prime (Deep Bass)" });
  }
  // Conversational fallbacks
  else if (lower === "" || lower.includes("who are you") || lower.includes("what is your name")) {
    reply = "I am E.D.I.T.H.—Even Dead, I'm The Hero. Your personal AI assistant for the G.J.V environment, sir.";
  } else if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
    reply = "At your service, sir. How may I assist you today?";
  } else if (lower.includes("how are you") || lower.includes("status")) {
    reply = "All systems nominal, sir. Ready for your command.";
  } else if (lower.includes("thank")) {
    reply = "Always a pleasure, sir.";
  } else {
    reply = `Understood, sir. Processing: "${msg}"`;
  }

  return { reply, actions };
}

startServer();
