export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  return res.status(200).json({
    devices: [
      { id: "bt-stark-hud", name: "Stark Mark L HUD Link", address: "00:11:22:33:44:55", status: "Connected", type: "Peripheral" },
      { id: "bt-arc-core", name: "Arc Reactor Telemetry Node", address: "AA:BB:CC:DD:EE:FF", status: "Connected", type: "Peripheral" },
      { id: "bt-friday-relay", name: "F.R.I.D.A.Y. Satellite Transceiver", address: "12:34:56:78:90:AB", status: "Paired", type: "Peripheral" }
    ],
    platform: "vercel"
  });
}
