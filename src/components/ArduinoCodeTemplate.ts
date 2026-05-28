export interface WifiConfig {
  wifiSsid: string;
  wifiPassword: string;
  botToken: string;
  chatId: string;
  firebaseUrl: string;
  firebaseAuth: string;
  useFirebase: boolean;
  cloudUrl: string;
}

export function generateArduinoCode(config: WifiConfig): string {
  const {
    wifiSsid = "YOUR_WIFI_SSID",
    wifiPassword = "YOUR_WIFI_PASSWORD",
    botToken = "YOUR_BOT_TOKEN",
    chatId = "YOUR_CHAT_ID",
    cloudUrl = "https://your-cloudrun-url.run.app"
  } = config;

  // Clean the URL for REST API usage
  const cleanCloudUrl = cloudUrl.replace(/\/$/, "");

  return `/**
 * =================================================================================================
 * PROJEK SMART HOME IoT 4-CHANNEL RELAY, DHT SENSOR & TELEGRAM BOT DENGAN WEB DASHBOARD
 * Filename: smart_home_telegram_web_esp32.ino
 * Deskripsi: Program untuk mengontrol 4 Lampu/Relay melalui Telegram Bot serta sinkronisasi dua arah.
 * =================================================================================================
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <DHT.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <UniversalTelegramBot.h>

// === WIFI & BOT SETTINGS ===
#define WIFI_SSID "${wifiSsid}"
#define WIFI_PASSWORD "${wifiPassword}"
#define BOT_TOKEN "${botToken}"
#define CHAT_ID "${chatId}"

const char* host_sync_url = "${cleanCloudUrl}/api/esp32/update";

// === PIN CONFIGURATION ===
#define DHT_PIN 4
#define DHT_TYPE DHT11

#define RELAY_1 27
#define RELAY_2 26
#define RELAY_3 25
#define RELAY_4 14

// Relay active LOW logic
#define RELAY_ON LOW
#define RELAY_OFF HIGH

DHT dht(DHT_PIN, DHT_TYPE);
WiFiClientSecure client;
UniversalTelegramBot bot(BOT_TOKEN, client);

unsigned long last_time_reading = 0;
const unsigned long dht_delay = 5000; // Baca sensor tiap 5 detik

unsigned long last_time_bot = 0;
const unsigned long bot_delay = 1000; // Polling pesan Telegram tiap 1 detik

unsigned long last_time_sync = 0;
const unsigned long sync_delay = 3000; // Sinkron server tiap 3 detik

float temperature = 0.0;
float humidity = 0.0;

bool r1_state = false;
bool r2_state = false;
bool r3_state = false;
bool r4_state = false;

// Deklarasi fungsi agar tidak error urutan kompilasi
void stateRelayAll(bool s1, bool s2, bool s3, bool s4);
void controlRelay(int pin, bool state);
void handleTelegramMessage(int numNewMessages);
void syncWithServer();
void variation1();
void variation2();
void allOff();

void setup() {
  Serial.begin(115200);
  dht.begin();
  
  pinMode(RELAY_1, OUTPUT);
  pinMode(RELAY_2, OUTPUT);
  pinMode(RELAY_3, OUTPUT);
  pinMode(RELAY_4, OUTPUT);
  
  // Set kondisi awal semua relay mati tanpa mengirim pesan Telegram (karena wifi belum ada)
  stateRelayAll(false, false, false, false);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Menghubungkan ke Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("");
  Serial.println("Wi-Fi Terkoneksi!");
  Serial.print("Alamat IP ESP32: ");
  Serial.println(WiFi.localIP());

  client.setInsecure(); // Bypass cert checks demi latency tinggi
  
  bot.sendMessage(CHAT_ID, "Sistem Smart Home Siri-IoT ESP32 Aktif Terkoneksi!", "");
  
  Serial.println("Sistem IoT Siap Berkomunikasi!");
}

void loop() {
  unsigned long current_millis = millis();
 
  if (current_millis - last_time_reading > dht_delay) {
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    
    if (!isnan(t) && !isnan(h)) {
      temperature = t;
      humidity = h;
      Serial.printf("Suhu: %.2fC, Lembab: %.2f%%\\n", temperature, humidity);
    }
    last_time_reading = current_millis;
  }

  if (current_millis - last_time_bot > bot_delay) {
    int numNewMessages = bot.getUpdates(bot.last_message_received + 1);
    while (numNewMessages) {
      handleTelegramMessage(numNewMessages);
      numNewMessages = bot.getUpdates(bot.last_message_received + 1);
    }
    last_time_bot = current_millis;
  }

  if (current_millis - last_time_sync > sync_delay) {
    syncWithServer();
    last_time_sync = current_millis;
  }
}

void controlRelay(int pin, bool state) {
  digitalWrite(pin, state ? RELAY_ON : RELAY_OFF);
}

void allOff() {
  stateRelayAll(false, false, false, false);
  if (WiFi.status() == WL_CONNECTED) {
    bot.sendMessage(CHAT_ID, "Semua relay berhasil dinonaktifkan.", "");
  }
}

void stateRelayAll(bool s1, bool s2, bool s3, bool s4) {
  r1_state = s1;
  r2_state = s2;
  r3_state = s3;
  r4_state = s4;
  
  controlRelay(RELAY_1, r1_state);
  controlRelay(RELAY_2, r2_state);
  controlRelay(RELAY_3, r3_state);
  controlRelay(RELAY_4, r4_state);
}

void variation1() {
  Serial.println("Menjalankan variasi 1...");
  bot.sendMessage(CHAT_ID, "Menyalakan Variasi Jumper 1 (Running LED)...", "");
  
  stateRelayAll(true, false, false, false); delay(500);
  stateRelayAll(false, true, false, false); delay(500);
  stateRelayAll(false, false, true, false); delay(500);
  stateRelayAll(false, false, false, true); delay(500);
  stateRelayAll(false, false, false, false);
}

void variation2() {
  Serial.println("Menjalankan variasi 2...");
  bot.sendMessage(CHAT_ID, "Menyalakan Variasi Jumper 2 (Kedip Kombinasi)...", "");
  
  for(int i=0; i<3; i++) {
    stateRelayAll(true, false, true, false); delay(400);
    stateRelayAll(false, true, false, true); delay(400);
  }
  stateRelayAll(false, false, false, false);
}

void handleTelegramMessage(int numNewMessages) {
  for (int i = 0; i < numNewMessages; i++) {
    String chat_id = String(bot.messages[i].chat_id);
    if (chat_id != CHAT_ID) {
      bot.sendMessage(chat_id, "Akses Smart Home Ditolak! Hubungi @Admin", "");
      continue;
    }
    
    String text = bot.messages[i].text;
    text.toLowerCase();
    
    Serial.println("Pesan Telegram Diterima: " + text);

    if (text == "/start") {
      String menu = "=== MENU UTAMA SIRI-IOT ===\\n\\n";
      menu += "🔧 RELAY TOGGLES:\\n";
      menu += "/lampu1_on - Nyalakan Lampu Teras\\n";
      menu += "/lampu1_off - Matikan Lampu Teras\\n";
      menu += "/lampu2_on - Nyalakan Lampu Kamar\\n";
      menu += "/lampu2_off - Matikan Lampu Kamar\\n";
      menu += "/lampu3_on - Nyalakan Ruang Tamu\\n";
      menu += "/lampu3_off - Matikan Ruang Tamu\\n";
      menu += "/lampu4_on - Nyalakan Kipas / AC\\n";
      menu += "/lampu4_off - Matikan Kipas / AC\\n\\n";
      menu += "🕹 METRICS & PATTERNS:\\n";
      menu += "/sensor - Cek Sensor DHT11\\n";
      menu += "/status - Amati Status All Relay\\n";
      menu += "/all_on - Hidupkan Semua\\n";
      menu += "/all_off - Padamkan Semua\\n";
      menu += "/variasi1 - Jalankan Pola Running\\n";
      menu += "/variasi2 - Jalankan Pola Kombinasi\\n";
      bot.sendMessage(chat_id, menu, "");
    }
    else if (text == "/lampu1_on" || text == "nyalakan lampu 1" || text == "lampu 1 hidup") {
      r1_state = true;
      controlRelay(RELAY_1, r1_state);
      bot.sendMessage(chat_id, "Relay 1 (Lampu Teras) AKTIF", "");
    }
    else if (text == "/lampu1_off" || text == "matikan lampu 1" || text == "lampu 1 mati") {
      r1_state = false;
      controlRelay(RELAY_1, r1_state);
      bot.sendMessage(chat_id, "Relay 1 (Lampu Teras) NONAKTIF", "");
    }
    else if (text == "/lampu2_on" || text == "nyalakan lampu 2" || text == "lampu 2 hidup") {
      r2_state = true;
      controlRelay(RELAY_2, r2_state);
      bot.sendMessage(chat_id, "Relay 2 (Lampu Kamar) AKTIF", "");
    }
    else if (text == "/lampu2_off" || text == "matikan lampu 2" || text == "lampu 2 mati") {
      r2_state = false;
      controlRelay(RELAY_2, r2_state);
      bot.sendMessage(chat_id, "Relay 2 (Lampu Kamar) NONAKTIF", "");
    }
    else if (text == "/lampu3_on" || text == "nyalakan lampu 3") {
      r3_state = true;
      controlRelay(RELAY_3, r3_state);
      bot.sendMessage(chat_id, "Relay 3 (Lampu Ruang Tamu) AKTIF", "");
    }
    else if (text == "/lampu3_off" || text == "matikan lampu 3") {
      r3_state = false;
      controlRelay(RELAY_3, r3_state);
      bot.sendMessage(chat_id, "Relay 3 (Lampu Ruang Tamu) NONAKTIF", "");
    }
    else if (text == "/lampu4_on" || text == "nyalakan kipas" || text == "nyalakan ac") {
      r4_state = true;
      controlRelay(RELAY_4, r4_state);
      bot.sendMessage(chat_id, "Relay 4 (Kipas / AC) AKTIF", "");
    }
    else if (text == "/lampu4_off" || text == "matikan kipas" || text == "matikan ac") {
      r4_state = false;
      controlRelay(RELAY_4, r4_state);
      bot.sendMessage(chat_id, "Relay 4 (Kipas / AC) NONAKTIF", "");
    }
    else if (text == "/all_on" || text == "nyalakan semua lampu") {
      stateRelayAll(true, true, true, true);
      bot.sendMessage(chat_id, "Semua Relay dihidupkan.", "");
    }
    else if (text == "/all_off" || text == "matikan semua" || text == "matikan lampu") {
      allOff();
    }
    else if (text == "/variasi1" || text == "nyalakan variasi 1") {
      variation1();
    }
    else if (text == "/variasi2" || text == "nyalakan variasi 2") {
      variation2();
    }
    else if (text == "/sensor" || text == "berapa temperatur" || text == "berapa kelembapan") {
      String reply = "🌡 Suhu: " + String(temperature, 1) + "C\\n💧 Kelembaban: " + String(humidity, 1) + "%";
      bot.sendMessage(chat_id, reply, "");
    }
    else if (text == "/status") {
      String reply = "Status Kelistrikan Rumah:\\n";
      reply += "Relay 1 [Teras Depan]: " + String(r1_state ? "ON" : "OFF") + "\\n";
      reply += "Relay 2 [Kamar Tidur]: " + String(r2_state ? "ON" : "OFF") + "\\n";
      reply += "Relay 3 [Ruang Tamu]: " + String(r3_state ? "ON" : "OFF") + "\\n";
      reply += "Relay 4 [Kipas / AC]: " + String(r4_state ? "ON" : "OFF");
      bot.sendMessage(chat_id, reply, "");
    }
  }
}

void syncWithServer() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(host_sync_url);
    http.addHeader("Content-Type", "application/json");

    StaticJsonDocument<200> doc;
    doc["temperature"] = temperature;
    doc["humidity"] = humidity;
    doc["ip_address"] = WiFi.localIP().toString();
    doc["wifi_signal"] = String(WiFi.RSSI()) + " dBm";
    
    JsonObject relay = doc.createNestedObject("relay");
    relay["relay1"] = r1_state;
    relay["relay2"] = r2_state;
    relay["relay3"] = r3_state;
    relay["relay4"] = r4_state;

    String json_payload;
    serializeJson(doc, json_payload);
    
    int httpResponseCode = http.POST(json_payload);
    if (httpResponseCode > 0) {
      String response = http.getString();
      
      StaticJsonDocument<512> resDoc;
      deserializeJson(resDoc, response);
      
      // Bisa membaca "success" (dari respons simulasi) atau status "success"/"status"
      bool is_success = (resDoc["success"] == true || resDoc["status"] == "success");
      if (is_success) {
        bool target_r1 = r1_state;
        bool target_r2 = r2_state;
        bool target_r3 = r3_state;
        bool target_r4 = r4_state;
        
        if (resDoc.containsKey("target_relay")) {
          target_r1 = resDoc["target_relay"]["relay1"];
          target_r2 = resDoc["target_relay"]["relay2"];
          target_r3 = resDoc["target_relay"]["relay3"];
          target_r4 = resDoc["target_relay"]["relay4"];
        } else if (resDoc.containsKey("relayTarget")) {
          target_r1 = resDoc["relayTarget"]["relay1"];
          target_r2 = resDoc["relayTarget"]["relay2"];
          target_r3 = resDoc["relayTarget"]["relay3"];
          target_r4 = resDoc["relayTarget"]["relay4"];
        }
        
        if (target_r1 != r1_state) {
          r1_state = target_r1;
          controlRelay(RELAY_1, r1_state);
        }
        if (target_r2 != r2_state) {
          r2_state = target_r2;
          controlRelay(RELAY_2, r2_state);
        }
        if (target_r3 != r3_state) {
          r3_state = target_r3;
          controlRelay(RELAY_3, r3_state);
        }
        if (target_r4 != r4_state) {
          r4_state = target_r4;
          controlRelay(RELAY_4, r4_state);
        }
        
        String last_cmd = "";
        if (resDoc.containsKey("command")) {
          last_cmd = resDoc["command"]["last_command"].as<String>();
        } else if (resDoc.containsKey("commandPending")) {
          last_cmd = resDoc["commandPending"]["last_command"].as<String>();
        }
        
        if (last_cmd == "VARIASI_1") {
          variation1();
        } else if (last_cmd == "VARIASI_2") {
          variation2();
        }
      }
    }
    http.end();
  }
}
`;
}
