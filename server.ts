import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// Define TypeScript structures for Smart Home IoT
interface RelayState {
  relay1: boolean;
  relay2: boolean;
  relay3: boolean;
  relay4: boolean;
}

interface SensorData {
  temperature: number;
  humidity: number;
  last_update: string;
}

interface ESP32Status {
  status: string;
  wifi_signal: string;
  ip_address: string;
  last_seen: string;
}

interface CommandState {
  source: string;
  last_command: string;
  updated_at: string;
}

interface ActivityLog {
  id: string;
  time: string;
  source: "web" | "telegram" | "esp32" | "system";
  event: string;
  type: "success" | "info" | "warning" | "command";
}

// In-Memory Database Store matching the Firebase database schema requested
const dbState = {
  relay: {
    relay1: false,
    relay2: false,
    relay3: false,
    relay4: false,
  } as RelayState,
  sensor: {
    temperature: 26.8,
    humidity: 62.4,
    last_update: new Date().toISOString(),
  } as SensorData,
  esp32: {
    status: "online",
    wifi_signal: "-68 dBm (Baik)",
    ip_address: "192.168.1.18",
    last_seen: new Date().toISOString(),
  } as ESP32Status,
  command: {
    source: "system",
    last_command: "Sistem Diaktifkan",
    updated_at: new Date().toISOString(),
  } as CommandState,
};

// Activity log for UI
const activityLogs: ActivityLog[] = [
  {
    id: "1",
    time: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    source: "system",
    event: "Sistem IoT Smart Home berhasil diinisialisasi.",
    type: "info",
  },
  {
    id: "2",
    time: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    source: "esp32",
    event: "ESP32 terhubung ke WiFi: 'Smart_Home_AP' (IP: 192.168.1.18).",
    type: "success",
  },
  {
    id: "3",
    time: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    source: "esp32",
    event: "Koneksi Telegram Bot terjalin sukses menggunakan token.",
    type: "success",
  },
];

// Helper to push logs with limit
function addLog(source: ActivityLog["source"], event: string, type: ActivityLog["type"]) {
  activityLogs.unshift({
    id: Math.random().toString(36).substring(2, 9),
    time: new Date().toISOString(),
    source,
    event,
    type,
  });
  if (activityLogs.length > 50) {
    activityLogs.pop();
  }
}

// Check ESP32 heartbeat and set offline if no update for 30s
function checkESP32Heartbeat() {
  const lastSeenMs = new Date(dbState.esp32.last_seen).getTime();
  const diffSec = (Date.now() - lastSeenMs) / 1000;
  if (diffSec > 45 && dbState.esp32.status !== "offline") {
    dbState.esp32.status = "offline";
    addLog("system", "ESP32 mati koneksi (Timeout Heartbeat > 45 detik).", "warning");
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Heartbeat check periodically
  setInterval(checkESP32Heartbeat, 10000);

  // --- API ROUTES ---

  // 1. Get current IoT status
  app.get("/api/status", (req, res) => {
    res.json({
      smart_home: dbState,
      logs: activityLogs.slice(0, 15),
    });
  });

  // 2. Control relay individually from Web
  app.post("/api/relay", (req, res) => {
    const { relay, value, source = "web" } = req.body;
    const rKey = relay as keyof RelayState;

    if (rKey in dbState.relay) {
      dbState.relay[rKey] = !!value;
      dbState.command = {
        source,
        last_command: `${value ? "MENYALAKAN" : "MEMATIKAN"} ${relay.toUpperCase()}`,
        updated_at: new Date().toISOString(),
      };
      
      const statusText = value ? "Aktif (ON)" : "Nonaktif (OFF)";
      const cleanRelayName = relay.replace("relay", "Lampu ");
      addLog(source as ActivityLog["source"], `Perintah: Mengubah ${cleanRelayName} menjadi ${statusText}.`, "command");
      
      res.json({ success: true, smart_home: dbState });
    } else {
      res.status(400).json({ success: false, error: "Relay tidak terdefinisi" });
    }
  });

  // 3. Execute LED variations
  app.post("/api/variation", (req, res) => {
    const { variation, source = "web" } = req.body;
    if (variation === 1 || variation === 2) {
      dbState.command = {
        source,
        last_command: `VARIASI_${variation}`,
        updated_at: new Date().toISOString(),
      };
      
      addLog(source as ActivityLog["source"], `Menjalankan pola variasi lampu Lampu ${variation}.`, "command");
      
      // Simulate variation state changes logic in server memory for UI realism
      if (variation === 1) {
        addLog("esp32", "Memulai Variasi 1: Lampu menyalakan bergantian 1-4 lalu mati.", "info");
      } else {
        addLog("esp32", "Memulai Variasi 2: Pola kedipan kombinasi (1&3 ON dan 2&4 OFF bergantian).", "info");
      }
      
      res.json({ success: true, smart_home: dbState });
    } else {
      res.status(400).json({ success: false, error: "Nomor variasi tidak valid" });
    }
  });

  // 4. Turn All Off
  app.post("/api/all-off", (req, res) => {
    const { source = "web" } = req.body;
    dbState.relay.relay1 = false;
    dbState.relay.relay2 = false;
    dbState.relay.relay3 = false;
    dbState.relay.relay4 = false;

    dbState.command = {
      source,
      last_command: "ALL_OFF",
      updated_at: new Date().toISOString(),
    };

    addLog(source as ActivityLog["source"], "Mematikan semua relay perangkat lampu.", "command");
    res.json({ success: true, smart_home: dbState });
  });

  // 5. ESP32 Direct Update Endpoint (Sync channel for physical hardware/simulation)
  app.post("/api/esp32/update", (req, res) => {
    const { temperature, humidity, wifi_signal, ip_address, relay } = req.body;
    
    // Update sensors if values exist
    if (typeof temperature === "number") dbState.sensor.temperature = parseFloat(temperature.toFixed(1));
    if (typeof humidity === "number") dbState.sensor.humidity = parseFloat(humidity.toFixed(1));
    dbState.sensor.last_update = new Date().toISOString();

    // Update ESP32 core details
    dbState.esp32.status = "online";
    dbState.esp32.last_seen = new Date().toISOString();
    if (ip_address) dbState.esp32.ip_address = ip_address;
    if (wifi_signal !== undefined) {
      dbState.esp32.wifi_signal = `${wifi_signal} dBm`;
    }

    // Sync relay state if requested by device
    if (relay && typeof relay === "object") {
      // If the command source is telegram, we let ESP32 state override because Telegram commands
      // directly affect the ESP32 pins. If the source is web, ESP32 will read target from
      // server state and apply it. Let's make it fully synced:
      if (dbState.command.source === "telegram" || dbState.command.source === "system") {
        dbState.relay.relay1 = !!relay.relay1;
        dbState.relay.relay2 = !!relay.relay2;
        dbState.relay.relay3 = !!relay.relay3;
        dbState.relay.relay4 = !!relay.relay4;
      }
    }

    // If there is an active command from web, return it to ESP32 to execute
    res.json({
      status: "success",
      relayTarget: dbState.relay,
      commandPending: dbState.command,
    });
  });

  // 6. Telegram Bot Simulation Routing
  app.post("/api/telegram/simulate", (req, res) => {
    const { text, user = "User" } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text command is required." });
    }

    addLog("telegram", `Pesan masuk dari @${user}: "${text}"`, "info");

    const cmd = text.trim();
    let reply = "";
    let systemAction = false;

    // Direct Commands Match
    if (cmd === "/start") {
      reply = `🏠 *Smart Home IoT Bot* 🏠\n\nSelamat datang @${user}!\n\nGunakan perintah berikut:\n💡 */lampu1_on* - Nyalakan Lampu 1\n🔌 */lampu1_off* - Matikan Lampu 1\n💡 */lampu2_on* - Nyalakan Lampu 2\n🔌 */lampu2_off* - Matikan Lampu 2\n💡 */lampu3_on* - Nyalakan Lampu 3\n🔌 */lampu3_off* - Matikan Lampu 3\n💡 */lampu4_on* - Nyalakan Lampu 4\n🔌 */lampu4_off* - Matikan Lampu 4\n\n📊 */sensor* - Tampilkan Suhu & Kelembaban\n⚙️ */status* - Status Semua Relay & Sensor\n⚡ */all_on* - Nyalakan semua lampu\n❄️ */all_off* - Matikan semua lampu\n🎭 */variasi1* - Jalankan Variasi Lampu 1\n🎭 */variasi2* - Jalankan Variasi Lampu 2\n\n💡 _Bot mendukung perintah suara (Voice Typing teks), coba pesan: "Nyalakan lampu 1" atau "Berapa temperaturnya?"_`;
    } else if (cmd === "/lampu1_on" || /nyalakan.*lampu.*1/gi.test(cmd)) {
      dbState.relay.relay1 = true;
      reply = "💡 *Lampu 1 berhasil dinyalakan!*";
      systemAction = true;
    } else if (cmd === "/lampu1_off" || /matikan.*lampu.*1/gi.test(cmd)) {
      dbState.relay.relay1 = false;
      reply = "🔌 *Lampu 1 berhasil dimatikan!*";
      systemAction = true;
    } else if (cmd === "/lampu2_on" || /nyalakan.*lampu.*2/gi.test(cmd)) {
      dbState.relay.relay2 = true;
      reply = "💡 *Lampu 2 berhasil dinyalakan!*";
      systemAction = true;
    } else if (cmd === "/lampu2_off" || /matikan.*lampu.*2/gi.test(cmd)) {
      dbState.relay.relay2 = false;
      reply = "🔌 *Lampu 2 berhasil dimatikan!*";
      systemAction = true;
    } else if (cmd === "/lampu3_on" || /nyalakan.*lampu.*3/gi.test(cmd)) {
      dbState.relay.relay3 = true;
      reply = "💡 *Lampu 3 berhasil dinyalakan!*";
      systemAction = true;
    } else if (cmd === "/lampu3_off" || /matikan.*lampu.*3/gi.test(cmd)) {
      dbState.relay.relay3 = false;
      reply = "🔌 *Lampu 3 berhasil dimatikan!*";
      systemAction = true;
    } else if (cmd === "/lampu4_on" || /nyalakan.*lampu.*4/gi.test(cmd)) {
      dbState.relay.relay4 = true;
      reply = "💡 *Lampu 4 berhasil dinyalakan!*";
      systemAction = true;
    } else if (cmd === "/lampu4_off" || /matikan.*lampu.*4/gi.test(cmd)) {
      dbState.relay.relay4 = false;
      reply = "🔌 *Lampu 4 berhasil dimatikan!*";
      systemAction = true;
    } else if (cmd === "/sensor" || /berapa.*temperatur/gi.test(cmd) || /berapa.*suhu/gi.test(cmd) || /berapa.*kelembap/gi.test(cmd)) {
      reply = `📊 *Data Sensor Realtime (DHT11/22)*\n\n🌡️ *Suhu:* ${dbState.sensor.temperature}°C\n💧 *Kelembapan:* ${dbState.sensor.humidity}%\n🕒 *Last Update:* ${new Date(dbState.sensor.last_update).toLocaleTimeString("id-ID")}`;
    } else if (cmd === "/status" || /bagaimana.*status/gi.test(cmd) || /cek.*perangkat/gi.test(cmd)) {
      const getS = (v: boolean) => (v ? "🟢 AKTIF (ON)" : "🔴 MATI (OFF)");
      reply = `⚙️ *Status Sistem Smart Home*\n\n💡 Lampu 1: ${getS(dbState.relay.relay1)}\n💡 Lampu 2: ${getS(dbState.relay.relay2)}\n💡 Lampu 3: ${getS(dbState.relay.relay3)}\n💡 Lampu 4: ${getS(dbState.relay.relay4)}\n\n🌡️ *Suhu:* ${dbState.sensor.temperature}°C\n💧 *Kelembapan:* ${dbState.sensor.humidity}%\n🌐 *ESP32:* ${dbState.esp32.status.toUpperCase()} (${dbState.esp32.wifi_signal})`;
    } else if (cmd === "/all_on" || /nyalakan.*semua.*lampu/gi.test(cmd) || /nyalakan.*semua/gi.test(cmd)) {
      dbState.relay.relay1 = true;
      dbState.relay.relay2 = true;
      dbState.relay.relay3 = true;
      dbState.relay.relay4 = true;
      reply = "⚡ *Semua Lampu (Relay 1-4) berhasil AKTIF!*";
      systemAction = true;
    } else if (cmd === "/all_off" || /matikan.*semua.*lampu/gi.test(cmd) || /matikan.*semua/gi.test(cmd)) {
      dbState.relay.relay1 = false;
      dbState.relay.relay2 = false;
      dbState.relay.relay3 = false;
      dbState.relay.relay4 = false;
      reply = "❄️ *Semua Lampu (Relay 1-4) berhasil DIMATIKAN!*";
      systemAction = true;
    } else if (cmd === "/variasi1" || /nyalakan.*variasi.*1/gi.test(cmd)) {
      dbState.command = {
        source: "telegram",
        last_command: "VARIASI_1",
        updated_at: new Date().toISOString(),
      };
      reply = "🎭 *Variasi 1 diaktifkan!* (Lampu menyala berurutan dari 1 ke 4 kemudian semua mati).";
      addLog("telegram", "Mengaktifkan Variasi Lampu 1 melalui Telegram.", "command");
      return res.json({ reply, smart_home: dbState });
    } else if (cmd === "/variasi2" || /nyalakan.*variasi.*2/gi.test(cmd)) {
      dbState.command = {
        source: "telegram",
        last_command: "VARIASI_2",
        updated_at: new Date().toISOString(),
      };
      reply = "🎭 *Variasi 2 diaktifkan!* (Pola kedipan kombinasi Lampu 1 & 3 bergantian dengan Lampu 2 & 4).";
      addLog("telegram", "Mengaktifkan Variasi Lampu 2 melalui Telegram.", "command");
      return res.json({ reply, smart_home: dbState });
    } else if (/nyalakan.*lampu/gi.test(cmd)) {
      dbState.relay.relay1 = true;
      reply = "💡 *Lampu berhasil dinyalakan!* (Default ke Lampu 1)";
      systemAction = true;
    } else if (/matikan.*lampu/gi.test(cmd)) {
      dbState.relay.relay1 = false;
      reply = "🔌 *Lampu berhasil dimatikan!* (Default ke Lampu 1)";
      systemAction = true;
    } else {
      reply = `⚠️ *Kemudi Tidak Dikenal!* \n\nHalo @${user}, bot tidak mengerti pesan "${cmd}".\nKetik */start* untuk daftar perintah atau gunakan voice typing teks seperti "Nyalakan lampu 1".`;
    }

    if (systemAction) {
      dbState.command = {
        source: "telegram",
        last_command: cmd.substring(0, 30),
        updated_at: new Date().toISOString(),
      };
      addLog("telegram", `Perintah Bot diterima: "${cmd}" -> Berhasil dieksekusi.`, "command");
    }

    res.json({ reply, smart_home: dbState });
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
