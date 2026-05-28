import React, { useState, useEffect, useRef } from 'react';
import { 
  Thermometer, 
  Droplets, 
  Lightbulb, 
  RefreshCw, 
  Send, 
  CheckCircle, 
  Activity, 
  Wifi, 
  Signal, 
  Play, 
  FileText, 
  Download, 
  User, 
  Settings as SettingsIcon, 
  Cpu, 
  Terminal, 
  Sparkles, 
  Clock, 
  Search, 
  Bell, 
  Sliders, 
  AlertTriangle,
  HelpCircle,
  FileSpreadsheet,
  ToggleRight,
  Plus,
  Trash2,
  BookOpen,
  Volume2,
  Layers,
  Info
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer
} from 'recharts';

import { SmartHomeState, ActivityLog, ChartDataPoint } from './types';
import { generateArduinoCode, WifiConfig } from './components/ArduinoCodeTemplate';

export default function App() {
  // Page Tab state matching sidebar
  type TabType = 'dashboard' | 'devices' | 'sensors' | 'automation' | 'report';
  const [activeTab, setActiveTab ] = useState<TabType>('dashboard');

  // Real-time backend IoT state
  const [state, setState] = useState<SmartHomeState>({
    relay: { relay1: false, relay2: false, relay3: false, relay4: false },
    sensor: { temperature: 26.8, humidity: 62.4, last_update: new Date().toISOString() },
    esp32: { status: "online", wifi_signal: "-68 dBm", ip_address: "192.168.1.18", last_seen: new Date().toISOString() },
    command: { source: "system", last_command: "Sistem Diaktifkan", updated_at: new Date().toISOString() }
  });

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);

  // Telebot simulator inputs
  const [teleMsg, setTeleMsg] = useState("");
  const [teleUser, setTeleUser] = useState("Mahasiswa_IoT");
  const [teleReplies, setTeleReplies] = useState<{ sender: 'bot' | 'user'; text: string; time: string }[]>([
    { sender: 'bot', text: "🤖 *Smart Home ESP32 Online!*\nSistem siap menerima perintah.\nKetik /start untuk melihat menu bantuan.", time: new Date().toLocaleTimeString() }
  ]);
  const teleChatEndRef = useRef<HTMLDivElement>(null);

  // ESP32 hardware simulator input controls (for live web demonstration mock triggers)
  const [liveTempInput, setLiveTempInput] = useState("27.5");
  const [liveHumInput, setLiveHumInput] = useState("61.2");
  const [liveWifiInput, setLiveWifiInput] = useState("-62");

  // Notifications list
  const [notifications, setNotifications] = useState<string[]>([
    "Sistem smart home diinisialisasi sukses.",
    "Bot Telegram mendeteksi chat ID pemilik terdaftar."
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Automation rules state
  const [rules, setRules] = useState([
    { id: "1", label: "Otomasi Suhu Tinggi", trigger: "Suhu > 30.0 °C", action: "Nyalakan Lampu 3 (Kipas Angin)", active: true },
    { id: "2", label: "Otomasi Kelembapan Tinggi", trigger: "Kelembaban > 70.0 %", action: "Matikan Semua Perangkat", active: false }
  ]);
  const [newRuleLabel, setNewRuleLabel] = useState("");
  const [newRuleThreshold, setNewRuleThreshold] = useState("30.0");
  const [newRuleTarget, setNewRuleTarget] = useState("relay3");

  // Hardware Config inputs for the .ino downloader
  const [wifiConfig, setWifiConfig] = useState<WifiConfig>({
    wifiSsid: "SmartHome_AP_WiFi",
    wifiPassword: "password_super_aman",
    botToken: "123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ",
    chatId: "987654321",
    firebaseUrl: "https://tugas-quiz-iot-default-rtdb.firebaseio.com",
    firebaseAuth: "abc123xyzSecretAuthTokenKey",
    useFirebase: false,
    cloudUrl: window.location.origin
  });

  const [sketchName, setSketchName] = useState("smart_home_telegram_web_esp32");

  // Load backend status directly
  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const data = await res.json();
        setState(data.smart_home);
        setLogs(data.logs);
      }
    } catch (err) {
      console.error("Gagal mendapatkan status dari API server:", err);
    }
  };

  // Generate historical points for sensors with beautiful fluctuations
  useEffect(() => {
    const arr: ChartDataPoint[] = [];
    let baseTemp = 25.5;
    let baseHum = 64.0;
    const now = new Date();
    for (let i = 12; i >= 0; i--) {
      const t = new Date(now.getTime() - i * 1000 * 60 * 10);
      baseTemp += (Math.random() - 0.5) * 1.2;
      baseHum += (Math.random() - 0.5) * 2;
      arr.push({
        time: t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        temperature: parseFloat(Math.max(18, Math.min(38, baseTemp)).toFixed(1)),
        humidity: parseFloat(Math.max(20, Math.min(95, baseHum)).toFixed(1))
      });
    }
    setChartData(arr);
  }, []);

  // Sync data regularly
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  // Push updates to chart on sensor changes
  useEffect(() => {
    if (state.sensor && state.sensor.temperature) {
      setChartData(prev => {
        const timeStr = new Date(state.sensor.last_update).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        // Don't add duplicate times
        if (prev.length > 0 && prev[prev.length - 1].time === timeStr) {
          return prev;
        }
        const appended = [...prev, {
          time: timeStr,
          temperature: state.sensor.temperature,
          humidity: state.sensor.humidity
        }];
        if (appended.length > 15) {
          appended.shift();
        }
        return appended;
      });
    }

    // Automation simple rule execution trigger
    rules.forEach(rule => {
      if (rule.active) {
        if (rule.id === "1" && state.sensor.temperature > 30.0) {
          if (!state.relay.relay3) {
            triggerRelay("relay3", true, "system");
            setNotifications(p => [`[AUTO] ${rule.label} terpicu: Kipas dinyalakan otomatis karena suhu ${state.sensor.temperature}°C`, ...p]);
          }
        }
        if (rule.id === "2" && state.sensor.humidity > 70.0) {
          if (state.relay.relay1 || state.relay.relay2 || state.relay.relay3 || state.relay.relay4) {
            triggerAllOff("system");
            setNotifications(p => [`[AUTO] ${rule.label} terpicu: Semua relay mati otomatis karena kelembaban ${state.sensor.humidity}%`, ...p]);
          }
        }
      }
    });

  }, [state.sensor.temperature, state.sensor.humidity]);

  // Scroll simulator Telegram to bottom
  useEffect(() => {
    teleChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [teleReplies]);

  // Toggle single relay via fetch REST api
  const triggerRelay = async (relay: string, value: boolean, source: string = "web") => {
    setLoading(true);
    try {
      const res = await fetch('/api/relay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relay, value, source })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.smart_home);
        setLogs(data.logs);
        setNotifications(prev => [`Status ${relay.toUpperCase()} diubah menjadi ${value ? "AKTIF" : "NONAKTIF"} via ${source.toUpperCase()}`, ...prev]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Trigger Light variation 1 or 2
  const triggerVariation = async (variation: number, source: string = "web") => {
    setLoading(true);
    try {
      const res = await fetch('/api/variation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variation, source })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.smart_home);
        setLogs(data.logs);
        setNotifications(prev => [`Variasi Pola Lampu ${variation} dijalankan via ${source.toUpperCase()}`, ...prev]);
        
        // Simulate local hardware response
        setTimeout(() => {
          fetchStatus();
        }, 1200);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Trigger turn all off
  const triggerAllOff = async (source: string = "web") => {
    setLoading(true);
    try {
      const res = await fetch('/api/all-off', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.smart_home);
        setLogs(data.logs);
        setNotifications(prev => [`Semua Lampu dimatikan via ${source.toUpperCase()}`, ...prev]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // ESP32 simulation client update handler (Inject mock sensors / live values directly to Node Backend)
  const handleESPUpdate = async () => {
    try {
      const tNum = parseFloat(liveTempInput) || 27.0;
      const hNum = parseFloat(liveHumInput) || 60.0;
      const rssiNum = parseInt(liveWifiInput) || -65;

      const res = await fetch('/api/esp32/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          temperature: tNum,
          humidity: hNum,
          wifi_signal: rssiNum,
          ip_address: "192.168.1.18",
          relay: state.relay
        })
      });

      if (res.ok) {
        const json = await res.json();
        fetchStatus();
        setNotifications(prev => ["ESP32 Simulator: Data sensor & denyut jantung terkirim berhasil ke server cloud.", ...prev]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle local simulation of sending message directly as if user typing to Telegram Bot
  const sendTelegramMsg = async (cmdText?: string) => {
    const textToSend = cmdText || teleMsg;
    if (!textToSend.trim()) return;

    // Add user's message bubble
    setTeleReplies(p => [...p, { sender: 'user', text: textToSend, time: new Date().toLocaleTimeString() }]);
    if (!cmdText) setTeleMsg("");

    try {
      const res = await fetch('/api/telegram/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSend,
          user: teleUser
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Add bot's reply bubble
        setTimeout(() => {
          setTeleReplies(p => [...p, { sender: 'bot', text: data.reply, time: new Date().toLocaleTimeString() }]);
          setState(data.smart_home);
          fetchStatus();
        }, 400);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Format Date for report
  const formatIndoDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("id-ID", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return dateStr;
    }
  };

  const downloadArduinoFile = () => {
    const code = generateArduinoCode(wifiConfig);
    const element = document.createElement("a");
    const file = new Blob([code], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    let filename = sketchName.trim();
    if (!filename) {
      filename = "smart_home_telegram_web_esp32";
    }
    if (!filename.endsWith(".ino")) {
      filename += ".ino";
    }
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleLabel.trim()) return;
    const cleanLabel = newRuleTarget.replace("relay", "Lampu ");
    const newRuleObj = {
      id: Math.random().toString(),
      label: newRuleLabel,
      trigger: `Suhu > ${parseFloat(newRuleThreshold).toFixed(1)} °C`,
      action: `Nyalakan ${cleanLabel.toUpperCase()}`,
      active: true
    };
    setRules(p => [...p, newRuleObj]);
    setNewRuleLabel("");
    setNotifications(prev => [`Aturan Otomasi baru didaftarkan: "${newRuleObj.label}"`, ...prev]);
  };

  const deleteRule = (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans">
      
      {/* SIDEBAR NAVIGATION with Geometric Balance Header */}
      <aside className="w-full md:w-68 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col p-6 shrink-0 print:hidden">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md font-display">
            S
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 font-display flex items-center gap-1">
              SMART<span className="text-indigo-600 italic underline decoration-2">IoT</span>
            </h1>
            <span className="text-[10px] text-slate-400 font-mono tracking-widest block uppercase">4-Ch Relay Hub</span>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          <button 
            id="nav-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${activeTab === 'dashboard' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className="text-base">🏠</span>
            <span>Dashboard</span>
          </button>

          <button 
            id="nav-devices"
            onClick={() => setActiveTab('devices')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${activeTab === 'devices' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className="text-base">💡</span>
            <span>Relay Control</span>
          </button>

          <button 
            id="nav-sensors"
            onClick={() => setActiveTab('sensors')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${activeTab === 'sensors' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className="text-base">🌡️</span>
            <span>Sensor & Bot Info</span>
          </button>

          <button 
            id="nav-automation"
            onClick={() => setActiveTab('automation')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${activeTab === 'automation' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className="text-base">🤖</span>
            <span>Otomasi Suhu</span>
          </button>

          <button 
            id="nav-report"
            onClick={() => setActiveTab('report')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${activeTab === 'report' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className="text-base">💻</span>
            <span className="flex-1 text-left">Generate Codingan Arduino</span>
            <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-1.5 py-0.5 rounded-full">Code</span>
          </button>
        </nav>

        {/* Info panel at bottom */}
        <div className="pt-6 border-t border-slate-100 mt-6 space-y-3">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
            <div className="flex items-center gap-2 mb-1.5 text-xs font-semibold text-slate-600">
              <Cpu className="w-3.5 h-3.5 text-slate-500" />
              <span>Simulasi ESP32</span>
            </div>
            <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">Masukkan nilai sensor simulasi di bawah lalu klik sinkronisasi.</p>
            <div className="grid grid-cols-2 gap-1.5 mb-1.5">
              <div>
                <label className="text-[9px] text-slate-400 uppercase font-mono tracking-widest">Suhu (°C)</label>
                <input 
                  type="number" 
                  step="0.1" 
                  value={liveTempInput}
                  onChange={e => setLiveTempInput(e.target.value)}
                  className="w-full bg-white text-xs px-1.5 py-1 border border-slate-200 rounded"
                />
              </div>
              <div>
                <label className="text-[9px] text-slate-400 uppercase font-mono tracking-widest">Lembab (%)</label>
                <input 
                  type="number" 
                  step="0.1" 
                  value={liveHumInput}
                  onChange={e => setLiveHumInput(e.target.value)}
                  className="w-full bg-white text-xs px-1.5 py-1 border border-slate-200 rounded"
                />
              </div>
            </div>
            <button 
              onClick={handleESPUpdate}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              <span>Kirim ke Cloud</span>
            </button>
          </div>
          
          <div className="text-[10px] text-slate-400 font-mono text-center">
            Pengerjaan TIK • 2026
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* HEADER TOPBAR */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-4 text-xs md:text-sm text-slate-500">
            <span className="font-semibold text-slate-900 hidden sm:inline">ESP32 Client:</span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${state.esp32.status === 'online' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              <span className={`w-2 h-2 rounded-full ${state.esp32.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              {state.esp32.status === 'online' ? 'Online via Cloud' : 'Offline / Timeout'}
            </span>
            <span className="hidden md:flex items-center gap-1 font-mono text-slate-400">
              IP: {state.esp32.ip_address}
            </span>
            <span className="hidden lg:flex items-center gap-1 text-slate-400">
              <Signal className="w-3.5 h-3.5 text-indigo-500" />
              Sinyal: {state.esp32.wifi_signal}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick Refresh Icon */}
            <button 
              onClick={fetchStatus}
              title="Refresh Paksa Status Realtime"
              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Notification Icon & Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg relative transition-colors cursor-pointer"
              >
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
                <Bell className="w-4.5 h-4.5" />
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200/80 p-4 z-50 animate-fadeIn">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-xs uppercase tracking-wide text-slate-500">Notifikasi Sistem (Sync)</h3>
                    <button onClick={() => setNotifications([])} className="text-[10px] text-red-500 hover:underline">Clear</button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 italic text-center py-4">Tidak ada notifikasi baru.</p>
                    ) : (
                      notifications.slice(0, 10).map((n, idx) => (
                        <div key={idx} className="text-xs bg-slate-50 p-2 rounded border-l-2 border-indigo-500">
                          {n}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2 border-l pl-4 border-slate-200">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 overflow-hidden">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden sm:block text-left">
                <span className="text-xs font-bold text-slate-800 block leading-tight">Admin Mahasiswa</span>
                <span className="text-[9px] text-slate-400 block tracking-wider uppercase">Tugas TIK</span>
              </div>
            </div>
          </div>
        </header>

        {/* LIVE APP VIEW AREA */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto print:p-0">
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* WELCOME BANNER WITH GEOMETRIC BALANCE ACCENT */}
              <div id="welcome-card" className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-indigo-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
                
                <div className="space-y-1.5 z-10">
                  <span className="bg-amber-400/20 text-amber-300 font-mono text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-full border border-amber-400/30">
                    Smart Home IoT Core • Quiz Aktif
                  </span>
                  <h2 className="text-2xl font-bold font-display tracking-tight">Sistem Sensor & 4 Relay Saling Transparan</h2>
                  <p className="text-indigo-100/90 text-sm max-w-xl">
                    Kontrol instan via Telegram Bot (perintah mengetik & teks suara), web interface realtime, dan otomasi cerdas cloud. Data sinkron terus-menerus.
                  </p>
                </div>

                <div className="flex gap-4 z-10 bg-indigo-950/40 p-3.5 rounded-xl border border-white/10 shrink-0">
                  <div className="text-center min-w-[70px]">
                    <div className="text-2xl font-bold font-mono text-emerald-400">{state.sensor.temperature}°C</div>
                    <div className="text-[10px] text-indigo-200 uppercase tracking-wider">Suhu DHT</div>
                  </div>
                  <div className="text-center border-l border-white/10 pl-4 min-w-[75px]">
                    <div className="text-2xl font-bold font-mono text-sky-400">{state.sensor.humidity}%</div>
                    <div className="text-[10px] text-indigo-200 uppercase tracking-wider">Kelembapan</div>
                  </div>
                </div>
              </div>

              {/* SENSOR STATS & POWER DIAGRAM GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Sensor Suhu</span>
                    <div className="p-2 bg-rose-50 rounded-xl text-rose-500">
                      <Thermometer className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-slate-900">
                    {state.sensor.temperature} <span className="text-xs text-slate-500">°C</span>
                  </div>
                  <div className="mt-2 text-xs text-rose-600 flex items-center gap-1">
                    <span className="font-semibold">{state.sensor.temperature > 30 ? "🔥 Suhu Tinggi (Kipas Aktif)" : "🟢 Suhu Normal"}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Kelembapan Udara</span>
                    <div className="p-2 bg-sky-50 rounded-xl text-sky-500">
                      <Droplets className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-slate-900">
                    {state.sensor.humidity} <span className="text-xs text-slate-500">% RH</span>
                  </div>
                  <div className="mt-2 text-xs text-sky-600 flex items-center gap-1 font-semibold">
                    <span>{state.sensor.humidity > 70 ? "🌧️ Sangat Lembab" : "🟢 Kelembapan Aman"}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Instruksi Cloud</span>
                    <div className="p-2 bg-violet-50 rounded-xl text-violet-500">
                      <Terminal className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-sm font-bold font-mono text-slate-800 truncate" title={state.command.last_command}>
                    {state.command.last_command || "Tidak Ada Perintah"}
                  </div>
                  <div className="mt-2.5 text-[10px] text-slate-400 uppercase font-mono tracking-wider flex justify-between items-center">
                    <span>Sumber: {state.command.source.toUpperCase()}</span>
                    <span>{new Date(state.command.updated_at).toLocaleTimeString("id-ID")}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Detak WiFi (ESP32)</span>
                    <div className="p-2 bg-indigo-50 rounded-xl text-indigo-500">
                      <Wifi className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-sm font-bold font-mono text-slate-800">
                    {state.esp32.status === 'online' ? 'Koneksi Stabil' : 'Koneksi Terputus'}
                  </div>
                  <div className="mt-2.5 text-[10px] text-slate-400 flex items-center justify-between">
                    <span>{state.esp32.wifi_signal}</span>
                    <span>Aktif 5 detik sekali</span>
                  </div>
                </div>
              </div>

              {/* MAIN METRIC LAYOUT: LEFTSIDE CONTROLS & RIGHTSIDE TELEBOT / LOGS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* 4 RELAYS CONTROL GRID */}
                <div className="lg:col-span-8 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
                      <span>💡</span> Status Relay 4-Channel (Demo Rumah)
                    </h3>
                    <span className="text-xs text-indigo-600 font-semibold font-mono bg-indigo-50 px-2.5 py-1 rounded-lg">Active LOW Optocoupler Module</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* LAMP 1 */}
                    <div id="relay-card-1" className={`bg-white border rounded-2xl p-5 shadow-sm transition-all duration-200 ${state.relay.relay1 ? 'border-emerald-200 ring-2 ring-emerald-500/10' : 'border-slate-200/90'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1">
                          <span className="bg-slate-100 text-slate-600 font-mono text-[9px] uppercase font-semibold px-2 py-0.5 rounded">GPIO 16</span>
                          <h4 className="font-bold text-slate-800 text-sm">Lampu 1: Lampu Belajar</h4>
                          <span className="text-[10px] text-indigo-500 tracking-wider font-mono block">Relay 1 DC 5V</span>
                        </div>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${state.relay.relay1 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          {state.relay.relay1 ? 'ON' : 'OFF'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => triggerRelay('relay1', true)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${state.relay.relay1 ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          ON
                        </button>
                        <button 
                          onClick={() => triggerRelay('relay1', false)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${!state.relay.relay1 ? 'bg-slate-800 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          OFF
                        </button>
                      </div>
                    </div>

                    {/* LAMP 2 */}
                    <div id="relay-card-2" className={`bg-white border rounded-2xl p-5 shadow-sm transition-all duration-200 ${state.relay.relay2 ? 'border-emerald-200 ring-2 ring-emerald-500/10' : 'border-slate-200/90'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1">
                          <span className="bg-slate-100 text-slate-600 font-mono text-[9px] uppercase font-semibold px-2 py-0.5 rounded">GPIO 17</span>
                          <h4 className="font-bold text-slate-800 text-sm">Lampu 2: Lampu Teras utama</h4>
                          <span className="text-[10px] text-indigo-500 tracking-wider font-mono block">Relay 2 DC 5V</span>
                        </div>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${state.relay.relay2 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          {state.relay.relay2 ? 'ON' : 'OFF'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => triggerRelay('relay2', true)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${state.relay.relay2 ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          ON
                        </button>
                        <button 
                          onClick={() => triggerRelay('relay2', false)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${!state.relay.relay2 ? 'bg-slate-800 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          OFF
                        </button>
                      </div>
                    </div>

                    {/* LAMP 3 */}
                    <div id="relay-card-3" className={`bg-white border rounded-2xl p-5 shadow-sm transition-all duration-200 ${state.relay.relay3 ? 'border-emerald-200 ring-2 ring-emerald-500/10' : 'border-slate-200/90'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1">
                          <span className="bg-slate-100 text-slate-600 font-mono text-[9px] uppercase font-semibold px-2 py-0.5 rounded">GPIO 18</span>
                          <h4 className="font-bold text-slate-800 text-sm">Lampu 3: Lampu Kamar</h4>
                          <span className="text-[10px] text-indigo-500 tracking-wider font-mono block">Relay 3 DC 5V</span>
                        </div>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${state.relay.relay3 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          {state.relay.relay3 ? 'ON' : 'OFF'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => triggerRelay('relay3', true)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${state.relay.relay3 ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          ON
                        </button>
                        <button 
                          onClick={() => triggerRelay('relay3', false)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${!state.relay.relay3 ? 'bg-slate-800 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          OFF
                        </button>
                      </div>
                    </div>

                    {/* LAMP 4 */}
                    <div id="relay-card-4" className={`bg-white border rounded-2xl p-5 shadow-sm transition-all duration-200 ${state.relay.relay4 ? 'border-emerald-200 ring-2 ring-emerald-500/10' : 'border-slate-200/90'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1">
                          <span className="bg-slate-100 text-slate-600 font-mono text-[9px] uppercase font-semibold px-2 py-0.5 rounded">GPIO 19</span>
                          <h4 className="font-bold text-slate-800 text-sm">Lampu 4: Lampu Meja Belajar</h4>
                          <span className="text-[10px] text-indigo-500 tracking-wider font-mono block">Relay 4 DC 5V</span>
                        </div>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${state.relay.relay4 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          {state.relay.relay4 ? 'ON' : 'OFF'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => triggerRelay('relay4', true)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${state.relay.relay4 ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          ON
                        </button>
                        <button 
                          onClick={() => triggerRelay('relay4', false)}
                          disabled={loading}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${!state.relay.relay4 ? 'bg-slate-800 text-white shadow-sm' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                        >
                          OFF
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* SENSOR MONITORING REALTIME GRAPH */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">Grafik Monitoring Historis Suhu & Kelembaban</h4>
                        <p className="text-xs text-slate-400">Pembacaan sensor DHT11/22 secara non-blocking</p>
                      </div>
                      <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                        <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full inline-block animate-pulse"></span>
                        Terhubung Cloud
                      </span>
                    </div>

                    <div className="h-64">
                      {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                            <YAxis stroke="#94a3b8" fontSize={11} />
                            <ChartTooltip 
                              contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} 
                            />
                            <Area type="monotone" name="Suhu (°C)" dataKey="temperature" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorTemp)" />
                            <Area type="monotone" name="Kelembapan (%)" dataKey="humidity" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorHum)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Mempersiapkan visualisasi grafik...</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* QUICK COMMANDS & TELEGRAM SIMULATOR COLLAPSIBLE */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* QUICK MASTER COMMANDS */}
                  <div className="bg-white border border-slate-200/95 rounded-2xl p-5 shadow-sm">
                    <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
                      <span className="text-amber-500">⚡</span> Menu Perangkat Global
                    </h3>
                    
                    <div className="space-y-3">
                      <button 
                        onClick={() => triggerAllOff('web')}
                        disabled={loading}
                        className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                      >
                        🚫 MATIKAN SEMUA RELAY
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => triggerVariation(1, 'web')}
                          disabled={loading}
                          className="py-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <span className="text-xl">✨</span>
                          <span className="text-[10px] font-bold">Variasi 1</span>
                        </button>
                        <button 
                          onClick={() => triggerVariation(2, 'web')}
                          disabled={loading}
                          className="py-4 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <span className="text-xl">🌈</span>
                          <span className="text-[10px] font-bold">Variasi 2</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* INTERACTIVE TELEGRAM CHAT BOT SIMULATOR */}
                  <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-lg border border-slate-800 flex flex-col h-[420px]">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold shadow">
                          TG
                        </div>
                        <div>
                          <h4 className="text-xs font-bold font-display tracking-wide flex items-center gap-1.5">
                            Telegram Bot Simulator
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block"></span>
                          </h4>
                          <span className="text-[9px] text-slate-400 block font-mono">@SmartHome_IoT_QuisBot</span>
                        </div>
                      </div>
                      
                      {/* Name editor popup inside bot */}
                      <input 
                        type="text" 
                        value={teleUser}
                        onChange={e => setTeleUser(e.target.value)}
                        placeholder="Nama telegram"
                        title="Ubah Username Telegram Anda"
                        className="bg-slate-800 text-[10px] w-24 px-1.5 py-0.5 border border-slate-700 rounded text-slate-200"
                      />
                    </div>

                    {/* Chat Bubble List */}
                    <div className="flex-1 overflow-y-auto py-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700 text-[10px] text-slate-300">
                        💡 <strong>Simulasikan Perintah Telegram:</strong> Ketik perintah di bawah atau coba ketik <i>"Berapa temperaturnya?"</i>, <i>"Nyalakan semua lampu"</i>, atau perintah suara (Voice typing).
                      </div>

                      {teleReplies.map((r, idx) => (
                        <div key={idx} className={`flex flex-col ${r.sender === 'user' ? 'items-end' : 'items-start'}`}>
                          <div className="text-[9px] text-slate-500 mb-0.5 px-1">
                            {r.sender === 'user' ? `@${teleUser}` : 'Smart Home Bot'}
                          </div>
                          <div className={`max-w-[85%] text-xs px-3 py-2.5 rounded-2xl ${r.sender === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-none'}`}>
                            {r.text.split('\n').map((line, lIdx) => (
                              <p key={lIdx} className="mb-0.5 leading-relaxed">{line}</p>
                            ))}
                          </div>
                          <div className="text-[8px] text-slate-600 mt-0.5 px-1 font-mono">
                            {r.time}
                          </div>
                        </div>
                      ))}
                      <div ref={teleChatEndRef} />
                    </div>

                    {/* Pre-made quick click speech-to-text examples */}
                    <div className="py-2 flex flex-wrap gap-1 border-t border-slate-800 shrink-0">
                      <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold block w-full mb-1">Pilih Perintah Suara Cepat / Teks:</span>
                      <button 
                        onClick={() => sendTelegramMsg("Nyalakan lampu 1")} 
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] px-2 py-0.5 rounded cursor-pointer transition-colors"
                      >
                        🎙️ "Nyalakan lampu 1"
                      </button>
                      <button 
                        onClick={() => sendTelegramMsg("Berapa temperatur?")} 
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] px-2 py-0.5 rounded cursor-pointer transition-colors"
                      >
                        🌡️ "Berapa temperatur?"
                      </button>
                      <button 
                        onClick={() => sendTelegramMsg("Matikan semua lampu")} 
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] px-2 py-0.5 rounded cursor-pointer transition-colors"
                      >
                        ❄️ "Matikan semua lampu"
                      </button>
                      <button 
                        onClick={() => sendTelegramMsg("/status")} 
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                      >
                        ⚙️ /status
                      </button>
                    </div>

                    {/* Input send bar */}
                    <form onSubmit={(e) => { e.preventDefault(); sendTelegramMsg(); }} className="flex gap-1.5 shrink-0 pt-2 border-t border-slate-800">
                      <input 
                        type="text" 
                        value={teleMsg}
                        onChange={e => setTeleMsg(e.target.value)}
                        placeholder="Kirim bot command, misal /start..."
                        className="flex-1 bg-slate-800 border border-slate-700 text-xs px-3 py-2 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                      <button 
                        type="submit" 
                        className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer transition-transform duration-100 flex items-center justify-center shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>

                </div>
              </div>

              {/* RECENT ACTIVITY LOGS PANEL */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Riwayat Aktivitas IoT Terbaru (Sync Cloud Log)</h3>
                    <p className="text-xs text-slate-400">Log sinkronisasi dual-channel dari Telegram, Web Dashboard, dan Hardware ESP32</p>
                  </div>
                  <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-lg font-bold font-mono">
                    Total: {logs.length} Log
                  </span>
                </div>

                <div className="space-y-3.5 max-h-64 overflow-y-auto font-mono text-xs text-slate-600 pr-2">
                  {logs.slice(0, 10).map((log) => {
                    const timeStr = new Date(log.time).toLocaleTimeString("id-ID");
                    const getBadge = (src: string) => {
                      if (src === 'telegram') return 'bg-sky-100 text-sky-800 border border-sky-200';
                      if (src === 'esp32') return 'bg-amber-100 text-amber-800 border-amber-200';
                      if (src === 'system') return 'bg-indigo-100 text-indigo-800 border-indigo-200';
                      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
                    };
                    return (
                      <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100/70 border border-slate-100 transition-colors gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded tracking-wide uppercase ${getBadge(log.source)}`}>
                            {log.source === 'web' ? 'Dashboard' : log.source}
                          </span>
                          <span className="text-xs text-slate-800">{log.event}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 shrink-0 select-none">
                          <Clock className="w-3 h-3" />
                          <span>{timeStr} • {new Date(log.time).toLocaleDateString("id-ID")}</span>
                        </div>
                      </div>
                    );
                  })}
                  
                  {logs.length === 0 && (
                    <div className="text-center italic text-slate-400 py-6">Belum ada logs tersimpan.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RELAY DEEP CONTROL */}
          {activeTab === 'devices' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
                      <span>🔌</span> Kontrol Relay Detail & Penjadwalan Simulasi
                    </h2>
                    <p className="text-xs text-slate-400">Lakukan simulasi kelistrikan perangkat output Smart Home secara offline maupun online dari dashboard.</p>
                  </div>
                  <button 
                    onClick={() => triggerAllOff('web')}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition-colors"
                  >
                    Matikan Semua Lampu (Master Off)
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Relay 1 Container */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-800 font-mono font-bold px-2 py-0.5 rounded">RELAY 1 • GPIO 16</span>
                        <h3 className="font-bold text-slate-800 text-base mt-1.5">Lampu Belajar Utarna</h3>
                        <p className="text-xs text-slate-400">Simulasikan lampu membaca dengan konsumsi daya 10 Watt.</p>
                      </div>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs ${state.relay.relay1 ? 'bg-amber-100 text-amber-700 border-2 border-amber-300' : 'bg-slate-200 text-slate-400'}`}>
                        <Lightbulb className={`w-6 h-6 ${state.relay.relay1 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => triggerRelay('relay1', true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${state.relay.relay1 ? 'bg-amber-500 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        AKTIFKAN (LOW)
                      </button>
                      <button 
                        onClick={() => triggerRelay('relay1', false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${!state.relay.relay1 ? 'bg-slate-800 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        MATIKAN (HIGH)
                      </button>
                    </div>
                  </div>

                  {/* Relay 2 Container */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-800 font-mono font-bold px-2 py-0.5 rounded">RELAY 2 • GPIO 17</span>
                        <h3 className="font-bold text-slate-800 text-base mt-1.5">Lampu Teras Depan</h3>
                        <p className="text-xs text-slate-400">Lampu keamanan luar ruangan, konsumsi daya 15 Watt LED.</p>
                      </div>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs ${state.relay.relay2 ? 'bg-amber-100 text-amber-700 border-2 border-amber-300' : 'bg-slate-200 text-slate-400'}`}>
                        <Lightbulb className={`w-6 h-6 ${state.relay.relay2 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => triggerRelay('relay2', true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${state.relay.relay2 ? 'bg-amber-500 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        AKTIFKAN (LOW)
                      </button>
                      <button 
                        onClick={() => triggerRelay('relay2', false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${!state.relay.relay2 ? 'bg-slate-800 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        MATIKAN (HIGH)
                      </button>
                    </div>
                  </div>

                  {/* Relay 3 Container */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-800 font-mono font-bold px-2 py-0.5 rounded">RELAY 3 • GPIO 18</span>
                        <h3 className="font-bold text-slate-800 text-base mt-1.5">Kipas Ruang Tengah</h3>
                        <p className="text-xs text-slate-400">Kipas angin 220V AC atau emulator Kipas DC 5V.</p>
                      </div>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs ${state.relay.relay3 ? 'bg-amber-100 text-amber-700 border-2 border-amber-300' : 'bg-slate-200 text-slate-400'}`}>
                        <Lightbulb className={`w-6 h-6 ${state.relay.relay3 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => triggerRelay('relay3', true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${state.relay.relay3 ? 'bg-amber-500 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        AKTIFKAN (LOW)
                      </button>
                      <button 
                        onClick={() => triggerRelay('relay3', false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${!state.relay.relay3 ? 'bg-slate-800 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        MATIKAN (HIGH)
                      </button>
                    </div>
                  </div>

                  {/* Relay 4 Container */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-800 font-mono font-bold px-2 py-0.5 rounded">RELAY 4 • GPIO 19</span>
                        <h3 className="font-bold text-slate-800 text-base mt-1.5">Lampu Kipas Hias</h3>
                        <p className="text-xs text-slate-400">Lampu tambahan untuk mempercantik ruangan tidur.</p>
                      </div>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs ${state.relay.relay4 ? 'bg-amber-100 text-amber-700 border-2 border-amber-300' : 'bg-slate-200 text-slate-400'}`}>
                        <Lightbulb className={`w-6 h-6 ${state.relay.relay4 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => triggerRelay('relay4', true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${state.relay.relay4 ? 'bg-amber-500 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        AKTIFKAN (LOW)
                      </button>
                      <button 
                        onClick={() => triggerRelay('relay4', false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${!state.relay.relay4 ? 'bg-slate-800 text-white shadow' : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'}`}
                      >
                        MATIKAN (HIGH)
                      </button>
                    </div>
                  </div>
                </div>

                {/* SAFETY ALERT FOR HIGH VOLTAGE */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4.5 mt-8 flex items-start gap-3.5">
                  <AlertTriangle className="w-5.5 h-5.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider">⚠️ Peringatan Keselamatan Tegangan Tinggi AC</h4>
                    <p className="text-xs text-amber-700 leading-relaxed mt-1">
                      Apabila modul relay 4 channel ini dihubungkan langsung ke tegangan AC 220V PLN (untuk mengontrol lampu rumah sungguhan), 
                      <strong> Dilarang keras menyentuh bagian bawah PCB modul relay atau terminal sekrup kabel saat beralih arus!</strong>. 
                      Gunakan box pelindung akrilik yang terisolasi dengan baik, gunakan saklar pengaman tambahan, dan minta bantuan teknisi listrik profesional berlisensi untuk pemasangan. Untuk pengerjaan quiz kuliah, sangat disarankan menggunakan beban lampu LED DC 5V/12V karena jauh lebih aman dari bahaya sengatan listrik.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: SENSORS & ACCURACY DETAIL */}
          {activeTab === 'sensors' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-bold font-display text-slate-900 mb-2">Bantuan Setup Telegram Bot via BotFather</h2>
                <p className="text-xs text-slate-500 mb-6">Instruksi lengkap langkah-demi-langkah bagi mahasiswa atau guru untuk mendaftarkan bot token dan chat ID secara detail.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Step Setups */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-wider">1. Daftarkan Bot via `@BotFather`</h3>
                    <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                      <li>Buka aplikasi Telegram di HP Anda dan cari username <strong className="text-indigo-600 font-mono">@BotFather</strong></li>
                      <li>Ketik perintah <code className="bg-white px-1 py-0.5 border rounded font-mono font-bold text-slate-800">/newbot</code> lalu tekan enter</li>
                      <li>Masukkan nama untuk Bot Anda, misal: <span className="font-semibold text-slate-800">Smart Home Quiz IOT</span></li>
                      <li>Masukkan username unik bot berkelahiran akhiran _bot, contoh: <span className="font-semibold text-slate-800">budi_smarthome_bot</span></li>
                      <li>BotFather akan membalas dengan memberikan <strong>API TOKEN BOT</strong> rahasia Anda. Simpan token tersebut untuk diisikan ke Arduino IDE!</li>
                    </ol>

                    <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-wider mt-6">2. Cari Tahu CHAT ID Anda</h3>
                    <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                      <li>Buka Telegram dan cari username <strong className="text-indigo-600 font-mono">@userinfobot</strong> atau <strong className="text-indigo-600 font-mono">@GetMyIDBot</strong></li>
                      <li>Kirim pesan sembarang atau ketik kembali <code className="bg-white px-1 py-0.5 border rounded font-mono font-bold text-slate-800">/start</code></li>
                      <li>Sistem bot akan membalas berupa deretan angka panjang unik Anda, contoh: <strong className="text-indigo-700 font-mono font-bold">128913312</strong>. Deretan angka ini adalah <strong>CHAT ID</strong> Anda</li>
                      <li>Kirim minimal satu kali chat start ke bot smart home baru Anda agar bot diijinkan mengirim pesan notifikasi ke HP Anda pertama kali.</li>
                    </ol>
                  </div>

                  {/* Visual Schema Cards */}
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Diagram Integrasi Pesan Telegram</h3>
                    
                    <div className="space-y-4">
                      {/* Diagram representation inside boxes */}
                      <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                          <span>Voice Typing dari Keyboard HP</span>
                        </div>
                        <p className="text-[10px] text-slate-500">Mengetik dengan menekan mikrofon keyboard mengubah suara ke teks ("Nyalakan lampu 1"). Bot membaca teks tersebut langsung.</p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <span>Notifikasi Push 2 Arah</span>
                        </div>
                        <p className="text-[10px] text-slate-500">Bila relay dialihkan melalui tombol web dashboard ini, ESP32 mendeteksi perubahan dari Firebase lalu mengirim pesan bot ke Telegram Anda secara auto!</p>
                      </div>

                      <div className="bg-indigo-900 text-white p-4.5 rounded-xl text-xs space-y-1">
                        <h4 className="font-bold flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          Tips Penilaian Quiz
                        </h4>
                        <p className="text-[11px] text-indigo-100 leading-relaxed">
                          Tunjukkan pengujian dua arah di depan dosen atau asisten laboratorium dengan mengontrol lampu lewat simulasi chat bot di sebelah kanan dashboard ini, dan lihat state lampu di panel control langsung singkron serentak dalam milidetik!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: AUTOMATION ON-THE-FLY TRIGGER */}
          {activeTab === 'automation' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
                      <span>🤖</span> Manajemen Aturan Otomasi Sensor (Smart Rules)
                    </h2>
                    <p className="text-xs text-slate-400">Atur kondisi tertentu agar ESP32 secara pintar menghidupkan atau mematikan relay tanpa campur tangan manusia.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Form to add condition */}
                  <form onSubmit={handleCreateRule} className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400">Buat Rule Baru</h3>
                    
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Nama Aturan</label>
                      <input 
                        type="text" 
                        required
                        value={newRuleLabel}
                        onChange={e => setNewRuleLabel(e.target.value)}
                        placeholder="Misal: Kipas Nyala Cepat"
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Memicu jika Suhu DHT melebihi (°C)</label>
                      <input 
                        type="number" 
                        step="0.5"
                        value={newRuleThreshold}
                        onChange={e => setNewRuleThreshold(e.target.value)}
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Maka Jalankan Perangkat</label>
                      <select 
                        value={newRuleTarget}
                        onChange={e => setNewRuleTarget(e.target.value)}
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-700"
                      >
                        <option value="relay1">Lampu 1 (Lampu Belajar)</option>
                        <option value="relay2">Lampu 2 (Lampu Teras)</option>
                        <option value="relay3">Lampu 3 (Kipas Angin)</option>
                        <option value="relay4">Lampu 4 (Lampu Hias)</option>
                      </select>
                    </div>

                    <button 
                      type="submit"
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold font-display cursor-pointer transition-colors"
                    >
                      Daftarkan Trigger Otomasi
                    </button>
                  </form>

                  {/* Current Active Rules */}
                  <div className="lg:col-span-8 space-y-3">
                    <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400 mb-2">Aturan Otomasi yang Terdaftar</h3>
                    
                    {rules.map((rule) => (
                      <div key={rule.id} className="bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center shadow-sm">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">{rule.label}</span>
                            <span className={`text-[9px] px-2 py-0.5 rounded font-mono font-semibold uppercase ${rule.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>
                              {rule.active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-normal">
                            Syarat: <strong className="text-indigo-600 font-mono">{rule.trigger}</strong>. Eksekusi: <strong className="text-emerald-600 font-mono">{rule.action}</strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => {
                              setRules(rules.map(r => r.id === rule.id ? { ...r, active: !r.active } : r));
                            }}
                            className="text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-2 py-1 rounded border border-slate-200/60 cursor-pointer"
                          >
                            Switch State
                          </button>
                          <button 
                            onClick={() => deleteRule(rule.id)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 5: GENERATE ARDUINO CODE */}
          {activeTab === 'report' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
                      <span>💻</span> Eksportir Kode & Kredensial Arduino IDE (ESP32)
                    </h2>
                    <p className="text-xs text-slate-400">Atur SSID WiFi, Token Bot Telegram, dan parameter Firebase kemudian unduh file .ino instan untuk mikrokontroler Anda.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left config form inputs */}
                  <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400">Konfigurasi WiFi & Cloud</h3>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1 text-indigo-600">Nama File Sketch (.ino)</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={sketchName}
                          onChange={e => setSketchName(e.target.value)}
                          className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg pr-10 focus:outline-none focus:border-indigo-500 font-mono"
                          placeholder="smart_home_telegram_web_esp32"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">.ino</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Pilih Konektivitas</label>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                          <input 
                            type="radio" 
                            checked={!wifiConfig.useFirebase}
                            onChange={() => setWifiConfig({ ...wifiConfig, useFirebase: false })}
                            className="text-indigo-600 focus:ring-indigo-500"
                          />
                          <span>Cloud REST API (Rekomendasi)</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                          <input 
                            type="radio" 
                            checked={wifiConfig.useFirebase}
                            onChange={() => setWifiConfig({ ...wifiConfig, useFirebase: true })}
                            className="text-indigo-600 focus:ring-indigo-500"
                          />
                          <span>Firebase RTDB</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Nama WiFi (WIFI_SSID)</label>
                      <input 
                        type="text" 
                        value={wifiConfig.wifiSsid}
                        onChange={e => setWifiConfig({ ...wifiConfig, wifiSsid: e.target.value })}
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Password WiFi (WIFI_PASSWORD)</label>
                      <input 
                        type="password" 
                        value={wifiConfig.wifiPassword}
                        onChange={e => setWifiConfig({ ...wifiConfig, wifiPassword: e.target.value })}
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="border-t border-slate-200/60 pt-3">
                      <label className="text-xs font-semibold text-slate-700 block mb-1 text-sky-600">Token Bot Telegram (BOT_TOKEN)</label>
                      <input 
                        type="text" 
                        value={wifiConfig.botToken}
                        onChange={e => setWifiConfig({ ...wifiConfig, botToken: e.target.value })}
                        placeholder="Misal: 123456789:ABCdef"
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1 text-sky-600">Telegram Chat ID (CHAT_ID)</label>
                      <input 
                        type="text" 
                        value={wifiConfig.chatId}
                        onChange={e => setWifiConfig({ ...wifiConfig, chatId: e.target.value })}
                        placeholder="Misal: 987654321"
                        className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {wifiConfig.useFirebase ? (
                      <div className="space-y-3 border-t border-slate-200/60 pt-3">
                        <div>
                          <label className="text-xs font-semibold text-slate-700 block mb-1 text-emerald-600">Firebase URL</label>
                          <input 
                            type="text" 
                            value={wifiConfig.firebaseUrl}
                            onChange={e => setWifiConfig({ ...wifiConfig, firebaseUrl: e.target.value })}
                            className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-700 block mb-1 text-emerald-600">Database Secret / Auth Token</label>
                          <input 
                            type="password" 
                            value={wifiConfig.firebaseAuth}
                            onChange={e => setWifiConfig({ ...wifiConfig, firebaseAuth: e.target.value })}
                            className="w-full bg-white text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="border-t border-slate-200/60 pt-3">
                        <label className="text-xs font-semibold text-slate-700 block mb-1 text-indigo-600">Web APP Host URL (Otomatis)</label>
                        <input 
                          type="text" 
                          readOnly
                          value={wifiConfig.cloudUrl}
                          className="w-full bg-slate-100/80 text-xs px-3 py-2 border border-slate-200 rounded-lg text-slate-500 font-mono select-all focus:outline-none"
                        />
                      </div>
                    )}

                    <button 
                      onClick={downloadArduinoFile}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-transform duration-100 shadow"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh File .ino Sekarang</span>
                    </button>
                  </div>

                  {/* Right live code viewer pane */}
                  <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col h-[520px]">
                    <div className="flex justify-between items-center pb-3 border-b border-slate-800 shrink-0">
                      <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-sans">Pratinjau Arduino Code</h3>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="text-indigo-400 font-sans text-xs">✏️</span>
                          <input 
                            type="text" 
                            value={sketchName} 
                            onChange={(e) => setSketchName(e.target.value)} 
                            placeholder="smart_home_telegram_web_esp32"
                            className="text-[11px] text-white font-mono bg-slate-950/80 border border-slate-800 rounded px-1.5 py-0.5 w-44 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-left"
                            title="Klik untuk mengubah nama sketsa"
                          />
                          <span className="text-[11px] text-slate-400 font-mono">.ino</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(generateArduinoCode(wifiConfig));
                          setNotifications(prev => ["Berhasil menyalin seluruh contoh source code ESP32 ke papan klip Anda.", ...prev]);
                        }}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold px-3 py-1.5 rounded cursor-pointer transition-colors"
                      >
                        Salin Kode
                      </button>
                    </div>

                    <div className="flex-1 overflow-auto py-3 bg-slate-950 rounded-xl p-4 border border-slate-900 mt-3 font-mono text-[9px] text-slate-300 select-all leading-normal whitespace-pre">
                      {generateArduinoCode(wifiConfig)}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}


        </div>
      </main>

    </div>
  );
}

