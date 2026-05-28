export interface CostItem {
  no: number;
  item: string;
  spec: string;
  qty: number;
  price: number;
  total: number;
  category: "Hardware" | "Software/Cloud" | "Operasional";
}

export interface TimelineItem {
  no: number;
  activity: string;
  duration: string;
  percentage: number;
  phase: string;
}

export const ESTIMATED_COSTS: CostItem[] = [
  { no: 1, item: "ESP32 DevKit V1", spec: "Dual-Core 240MHz, WiFi & Bluetooth Built-in", qty: 1, price: 65000, total: 65000, category: "Hardware" },
  { no: 2, item: "Sensor DHT22", spec: "Lebih akurat dibanding DHT11, Suhu & Kelembaban", qty: 1, price: 35000, total: 35000, category: "Hardware" },
  { no: 3, item: "Relay 4 Channel 5V DC", spec: "Optocoupler Protection, Active LOW", qty: 1, price: 38000, total: 38000, category: "Hardware" },
  { no: 4, item: "Lampu Demo LED 5V", spec: "Lampu simulasi aman (hindari tegangan tinggi AC)", qty: 4, price: 7500, total: 30000, category: "Hardware" },
  { no: 5, item: "Breadboard & Kabel Jumper", spec: "400 tie-points breadboard + 40pcs dupont cable", qty: 1, price: 25000, total: 25000, category: "Hardware" },
  { no: 6, item: "Power Adaptor 5V 2A", spec: "Adaptor HP standard + micro USB cable", qty: 1, price: 40000, total: 40000, category: "Hardware" },
  { no: 7, item: "Firebase Realtime Database", spec: "Cloud Database (Spark Free Plan)", qty: 1, price: 0, total: 0, category: "Software/Cloud" },
  { no: 8, item: "Telegram Bot API", spec: "Akses bot gratis via BotFather", qty: 1, price: 0, total: 0, category: "Software/Cloud" },
  { no: 9, item: "Hosting Web Dashboard", spec: "Vercel / Replit Deployment (Free Plan)", qty: 1, price: 0, total: 0, category: "Software/Cloud" },
  { no: 10, item: "Kotak Case Pelindung & Timah", spec: "Box X6 akrilik & pengerjaan solder/isolasi", qty: 1, price: 50000, total: 50000, category: "Operasional" },
];

export const PROJECT_TIMELINE: TimelineItem[] = [
  { no: 1, activity: "Analisis Kebutuhan & Desain Flowchart/Blok Diagram", duration: "Hari 1 - 2", percentage: 100, phase: "Perencanaan" },
  { no: 2, activity: "Pembelian Komponen Hardware & Persiapan Software (Arduino IDE)", duration: "Hari 3", percentage: 100, phase: "Persiapan" },
  { no: 3, activity: "Perakitan Hardware (ESP32, Relay 4-ch, Sensor DHT22, LED)", duration: "Hari 4", percentage: 100, phase: "Implementasi" },
  { no: 4, activity: "Coding ESP32 (UniversalTelegramBot & REST API / Firebase)", duration: "Hari 5 - 7", percentage: 100, phase: "Implementasi" },
  { no: 5, activity: "Pembuatan & Hosting Web Dashboard (React/Vite + Server Express)", duration: "Hari 8 - 10", percentage: 100, phase: "Web Dev" },
  { no: 6, activity: "Pengujian Integrasi 2-Arah (Telegram <=> Web <=> Hardware ESP32)", duration: "Hari 11 - 12", percentage: 100, phase: "Pengujian" },
  { no: 7, activity: "Penyusunan Laporan Quiz & Dokumentasi Hasil Akhir", duration: "Hari 13 - 14", percentage: 100, phase: "Dokumentasi" },
];

export const ASSESSMENT_CRITERIA = [
  { criteria: "Blok diagram & Flowchart", weight: "20%", focus: "Kebenaran alur logika, relasi hardware, and kejelasan struktur Mermaid." },
  { criteria: "Coding Telegram Bot", weight: "20%", focus: "Integrasi UniversalTelegramBot, respon cepat, dan dukung perintah berbasis teks suara." },
  { criteria: "Web Interface", weight: "20%", focus: "Web dashboard modern, responsif, sync realtime dengan ESP32 menggunakan cloud." },
  { criteria: "Opsi Variasi", weight: "20%", focus: "Implementasi 2 jenis pola variasi lampu LED via Telegram & Web Dashboard." },
  { criteria: "Dokumentasi Laporan", weight: "20%", focus: "Penyusunan laporan lengkap, rapi format akademik PDF, SDLC, estimasi biaya/waktu berkualitas." },
];

export const FLOWCHART_MERMAID = `flowchart TD
    Start([Mulai]) --> Init[Inisialisasi Serial, Pin Relay, & Sensor DHT]
    Init --> ConnectWiFi{Koneksi WiFi ssid}
    ConnectWiFi -- Gagal --> OfflineMode[Jalankan Offline Fallback Mode]
    ConnectWiFi -- Berhasil --> ConnectTelegram[Inisialisasi UniversalTelegramBot Secure Client]
    
    ConnectTelegram --> FetchLoop[Looping Utama Millis Pasif]
    OfflineMode --> FetchLoop
    
    %% Polling Telegram Bot
    FetchLoop --> CheckTele{Polling Telegram Bot?}
    CheckTele -- Ya --> ParseTeleCommand[Baca Pesan Masuk]
    ParseTeleCommand --> IsValidChat{Chat ID Valid?}
    IsValidChat -- Tidak --> BlockChat[Balas Akses Ditolak] --> FetchLoop
    IsValidChat -- Ya --> ActionTele[Eksekusi Relays / Baca Sensor / Trigger Variasi]
    ActionTele --> ReplyTele[Kirim Notifikasi Response Telegram]
    ReplyTele --> UpdateCloud1[Kirim Feedback Realtime Status ke Database Cloud]
    UpdateCloud1 --> FetchLoop
    
    %% Sinkronisasi Web Dashboard
    CheckTele -- Tidak --> CheckDB{Interval Sync Cloud 5 Detik?}
    CheckDB -- Ya --> ReadDHT[Baca Nilai Suhu & Kelembaban DHT]
    ReadDHT --> SyncCloud[Kirim Suhu & Kelembaban ke Server]
    SyncCloud --> FetchCommand[Ambil Pending Command dari Dashboard Web]
    FetchCommand --> NewCommand{Ada Perintah Web Baru?}
    NewCommand -- Ya --> ExecuteWebCmd[Eksekusi Relay / Variasi sesuai Web]
    ExecuteWebCmd --> UpdateCloud2[Kirim Feedback Status Akhir & Reset Command]
    UpdateCloud2 --> FetchLoop
    NewCommand -- Tidak --> FetchLoop
    CheckDB -- Tidak --> FetchLoop`;

export const BLOCK_DIAGRAM_MERMAID = `graph TD
    %% INPUT DEVICES
    subgraph INPUT_SENSORS [Sensor & Input Kontrol]
        A[Sensor DHT11 / DHT22] -- Membaca Suhu & Kelembaban --> C
        B1[Telegram Bot Client] -- Text / Voice Command --> C
        B2[Web Dashboard UI] -- Button Toggle / Variasi Command --> E
    end

    %% CENTER CONTROLLER
    subgraph MAIN_ESP32 [Pusat Kontrol Utama]
        C[Mikrokontroler ESP32 DevKit V1]
    end

    %% INTERNET / CLOUD LAYER
    subgraph DATABASE_CLOUD [Cloud Synchronization]
        E[Firebase Realtime Database / HTTP Cloud REST API]
    end

    %% OUTPUT DEVICES
    subgraph OUTPUT_PERANGKAT [Perangkat Output / Actuators]
        F[Relay 4-Channel 5V DC Active LOW]
        F --> G1[Lampu Belajar - Relay 1]
        F --> G2[Lampu Teras - Relay 2]
        F --> G3[Lampu Ruangan - Relay 3]
        F --> G4[Lampu Kipas - Relay 4]
    end

    %% INTER-CONNECTIONS
    C -- Polling & Kirim Status --> B1
    C -- REST API POST / Firebase Sync --> E
    E -- Kirim Target Relay / Command --> C
    C -- Pin GPIO Trigger LOW/HIGH --> F`;
