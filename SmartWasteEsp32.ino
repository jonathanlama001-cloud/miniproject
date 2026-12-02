#include <WiFi.h>
#include <WebServer.h>

const char* ssid = "Project_WiFi";
const char* password = "GreenBin2026";

const int TRIG_PIN = 5;
const int ECHO_PIN = 18;
const float BIN_HEIGHT_CM = 60.0; // Measure your bin's inside height

WebServer server(80);

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // Timeout prevents waiting indefinitely
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);

  if (duration == 0) return -1; // No valid reading
  return duration * 0.0343 / 2.0;
}

void handleData() {
  float distance = readDistanceCm();

  if (distance < 0) {
    server.send(500, "application/json", "{\"error\":\"Sensor reading failed\"}");
    return;
  }

  float fullness = ((BIN_HEIGHT_CM - distance) / BIN_HEIGHT_CM) * 100.0;
  fullness = constrain(fullness, 0, 100);

  String json = "{";
  json += "\"bins\":[{";
  json += "\"id\":\"BIN-001\",";
  json += "\"name\":\"Smart Bin\",";
  json += "\"location\":\"Project Demo\",";
  json += "\"fullness\":" + String(fullness, 1) + ",";
  json += "\"distance_cm\":" + String(distance, 1);
  json += "}]}";

  // Allow a browser on the same network to read the response
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to Wi-Fi");

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("ESP32 address: http://");
  Serial.println(WiFi.localIP());

  server.on("/data", HTTP_GET, handleData);
  server.begin();
}

void loop() {
  server.handleClient();
}
