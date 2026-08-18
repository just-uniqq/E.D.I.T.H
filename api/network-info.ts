export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  return res.status(200).json({
    ssid: "G.J.V Secure Matrix",
    signal: "100%",
    signalPct: 100,
    quality: "Optimal",
    bssid: "00:1A:2B:3C:4D:5E",
    radioType: "802.11ax (Wi-Fi 6E)",
    authentication: "WPA3-Enterprise",
    channel: "161",
    ipv4: "192.168.1.100",
    hostname: "edith-cloud-node",
    platform: "vercel",
  });
}
