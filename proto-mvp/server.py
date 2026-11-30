import csv
import hashlib
import json
import os
import urllib.parse
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, HTTPServer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
USERS_CSV = os.path.join(DATA_DIR, "users.csv")
INTEGRATIONS_CSV = os.path.join(DATA_DIR, "integrations.csv")
INCIDENTS_CSV = os.path.join(DATA_DIR, "incidents.csv")
NOTIFICATIONS_CSV = os.path.join(DATA_DIR, "notifications.csv")

def read_csv(file_path):
    if not os.path.exists(file_path):
        return []
    with open(file_path, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return list(reader)

def append_csv(file_path, row, fieldnames):
    exists = os.path.exists(file_path)
    with open(file_path, mode="a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        if not exists:
            writer.writeheader()
        writer.writerow(row)

class MVPHandler(SimpleHTTPRequestHandler):
    def send_json(self, status_code, data):
        response_bytes = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Content-Length", str(len(response_bytes)))
        self.end_headers()
        self.wfile.write(response_bytes)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/integrations":
            integrations = read_csv(INTEGRATIONS_CSV)
            return self.send_json(200, {"status": "ok", "data": integrations})

        elif path == "/api/incidents":
            incidents = read_csv(INCIDENTS_CSV)
            return self.send_json(200, {"status": "ok", "data": incidents})

        elif path == "/api/notifications":
            notifications = read_csv(NOTIFICATIONS_CSV)
            return self.send_json(200, {"status": "ok", "data": notifications})

        elif path == "/api/health":
            return self.send_json(200, {
                "status": "healthy",
                "cluster": "togglemaster-mvp-k8s",
                "stack": ["Prometheus", "Loki", "OpenTelemetry", "Datadog", "n8n", "GLPI", "GitHub Actions"]
            })

        # Servir arquivos estáticos (index.html, css, js)
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        content_len = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_len).decode("utf-8") if content_len > 0 else "{}"
        try:
            payload = json.loads(body)
        except Exception:
            payload = {}

        if path == "/api/login":
            username = payload.get("username", "").strip()
            password = payload.get("password", "").strip()
            pw_hash = hashlib.sha256(password.encode("utf-8")).hexdigest()
            users = read_csv(USERS_CSV)
            match = next((u for u in users if u.get("username") == username and u.get("password_hash") == pw_hash), None)
            if match:
                return self.send_json(200, {
                    "token": f"jwt-fake-{username}-{int(datetime.now().timestamp())}",
                    "username": username,
                    "role": match.get("role")
                })
            return self.send_json(401, {"detail": "Credenciais inválidas. Tente admin / admin123"})

        elif path == "/api/simulate-incident":
            # Simula a chegada de um alerta no n8n -> GitHub Actions ou GLPI -> Teams + Telegram
            incident_type = payload.get("type", "traffic_spike")
            service = payload.get("service", "api-gateway")
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            if incident_type == "traffic_spike":
                title = "Sobrecarga de Tráfego HTTP (RPS > 200)"
                resolution = "Self-Healing"
                action = "GitHub Actions: scale-service.yml (escala para 3 pods)"
                ticket = "N/A"
                severity = "ALERTA"
                msg_self = f"[Self-Healing Concluído] {service} escalado com sucesso via GitHub Actions!"
            elif incident_type == "memory_leak":
                title = "Esgotamento de Memória / Memory Leak"
                resolution = "Self-Healing"
                action = "GitHub Actions: restart-workload.yml (rollout restart)"
                ticket = "N/A"
                severity = "ALERTA"
                msg_self = f"[Self-Healing Concluído] Pod {service} reiniciado suavemente via GitHub Actions."
            elif incident_type == "disk_full":
                title = "Volume PVC Quase Cheio (> 95%)"
                resolution = "Ação Humana"
                action = "n8n invocou GLPI API -> Chamado P1 Aberto"
                ticket = f"#GLPI-{int(datetime.now().timestamp()) % 100000}"
                severity = "CRITICO"
                msg_self = f"[Chamado GLPI {ticket}] Incidente Crítico em {service}: Requer expansão manual de volume PVC."
            else:
                title = "Corrupção de Schema SQL / DDL Incompatível"
                resolution = "Ação Humana"
                action = "n8n invocou GLPI API -> Chamado P1 Aberto"
                ticket = f"#GLPI-{int(datetime.now().timestamp()) % 100000}"
                severity = "CRITICO"
                msg_self = f"[Chamado GLPI {ticket}] Incidente Crítico em {service}: Falha de migração requer intervenção do DBA."

            # Registrar Incidente
            incidents = read_csv(INCIDENTS_CSV)
            new_inc_id = str(len(incidents) + 1)
            inc_row = {
                "id": new_inc_id,
                "incident_title": title,
                "trigger_type": "Monitor Alerta",
                "severity": severity,
                "resolution_type": resolution,
                "action_taken": action,
                "ticket_id": ticket,
                "target_service": service,
                "created_at": now
            }
            append_csv(INCIDENTS_CSV, inc_row, ["id", "incident_title", "trigger_type", "severity", "resolution_type", "action_taken", "ticket_id", "target_service", "created_at"])

            # Registrar Notificações nos Canais Teams e Telegram
            notifs = read_csv(NOTIFICATIONS_CSV)
            t_row = {
                "id": str(len(notifs) + 1),
                "channel": "Microsoft Teams",
                "title": msg_self,
                "recipient": "#noc-incidentes",
                "status": "Entregue",
                "delivered_at": now
            }
            tg_row = {
                "id": str(len(notifs) + 2),
                "channel": "Telegram",
                "title": msg_self,
                "recipient": "@NocAlertasBot (ID: -100234)",
                "status": "Entregue",
                "delivered_at": now
            }
            append_csv(NOTIFICATIONS_CSV, t_row, ["id", "channel", "title", "recipient", "status", "delivered_at"])
            append_csv(NOTIFICATIONS_CSV, tg_row, ["id", "channel", "title", "recipient", "status", "delivered_at"])

            return self.send_json(200, {
                "status": "ok",
                "incident": inc_row,
                "notifications": [t_row, tg_row]
            })

        return self.send_json(404, {"detail": "Endpoint não encontrado"})

def run():
    server_address = ("", 8080)
    httpd = HTTPServer(server_address, MVPHandler)
    print("=====================================================================")
    print("ToggleMaster MVP Demonstrator ativo!")
    print("URL Local: http://localhost:8080")
    print("Diretório: " + BASE_DIR)
    print("Pressione Ctrl+C para encerrar.")
    print("=====================================================================")
    httpd.serve_forever()

if __name__ == "__main__":
    run()
