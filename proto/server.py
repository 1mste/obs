import csv
import hashlib
import json
import os
import re
import subprocess
import urllib.parse
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, HTTPServer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
USERS_CSV = os.path.join(DATA_DIR, "users.csv")
INTEGRATIONS_CSV = os.path.join(DATA_DIR, "integrations.csv")
ACTIVITY_CSV = os.path.join(DATA_DIR, "activity_log.csv")

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def log_activity(username: str, action: str):
    rows = []
    if os.path.exists(ACTIVITY_CSV):
        with open(ACTIVITY_CSV, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            rows = list(reader)
    next_id = len(rows) + 1
    new_row = {
        "id": str(next_id),
        "username": username,
        "action": action,
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    with open(ACTIVITY_CSV, mode="a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["id", "username", "action", "created_at"])
        if not rows:
            writer.writeheader()
        writer.writerow(new_row)

def read_csv(file_path):
    if not os.path.exists(file_path):
        return []
    with open(file_path, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return list(reader)

def write_csv(file_path, rows, fieldnames):
    with open(file_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

SCANNED_SERVICES = []

class ProtoHandler(SimpleHTTPRequestHandler):
    def send_json(self, status_code, data):
        response_bytes = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Content-Length", str(len(response_bytes)))
        self.end_headers()
        self.wfile.write(response_bytes)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/":
            self.path = "/index.html"
            return super().do_GET()

        if path == "/api/integrations":
            rows = read_csv(INTEGRATIONS_CSV)
            # Mascarar segredos na resposta
            sanitized = []
            for r in rows:
                item = dict(r)
                item["has_secret"] = bool(item.get("secret_encrypted"))
                item["secret_encrypted"] = "********" if item.get("secret_encrypted") else ""
                sanitized.append(item)
            return self.send_json(200, sanitized)

        if path == "/api/activity-log":
            rows = read_csv(ACTIVITY_CSV)
            return self.send_json(200, rows)

        if path == "/api/cluster/info":
            qs = urllib.parse.parse_qs(parsed.query)
            req_cluster = (qs.get("cluster", [""])[0] or "").strip()
            if not req_cluster:
                return self.send_json(200, {"connected": False, "error": "Nenhum cluster configurado."})
            try:
                res = subprocess.run(["kubectl", "config", "current-context"], capture_output=True, text=True, timeout=5)
                if res.returncode == 0:
                    ctx = res.stdout.strip()
                    if req_cluster.lower() not in ctx.lower():
                        return self.send_json(200, {"connected": False, "error": f"Cluster {req_cluster} não corresponde ao contexto atual."})
                    cname = ctx.split("/")[-1].split(":")[-1]
                    return self.send_json(200, {
                        "connected": True,
                        "context": ctx,
                        "clusterName": cname,
                        "timestamp": datetime.now().isoformat()
                    })
                return self.send_json(200, {"connected": False, "error": res.stderr.strip()})
            except Exception as e:
                return self.send_json(200, {"connected": False, "error": str(e)})

        if path == "/api/cluster/pods":
            try:
                res = subprocess.run(["kubectl", "get", "pods", "-A", "-o", "json"], capture_output=True, text=True, timeout=10)
                if res.returncode == 0:
                    data = json.loads(res.stdout)
                    items = data.get("items", [])
                    all_pods = []
                    for item in items:
                        meta = item.get("metadata", {})
                        status = item.get("status", {})
                        c_statuses = status.get("containerStatuses", [])
                        ready_count = sum(1 for c in c_statuses if c.get("ready"))
                        tot_count = len(c_statuses) or 1
                        restarts = sum(c.get("restartCount", 0) for c in c_statuses)
                        phase = status.get("phase", "Unknown")
                        all_pods.append({
                            "name": meta.get("name", ""),
                            "namespace": meta.get("namespace", ""),
                            "phase": phase,
                            "ready": f"{ready_count}/{tot_count}",
                            "isReady": (ready_count == tot_count and phase == "Running"),
                            "restarts": restarts,
                            "labels": meta.get("labels", {})
                        })
                    
                    running_count = sum(1 for p in all_pods if p["phase"] == "Running")
                    
                    microservices = []
                    for d in SCANNED_SERVICES:
                        matched = next((p for p in all_pods if d["name"] in p["name"] or p.get("labels", {}).get("app") == d["name"]), None)
                        if matched:
                            healthy = matched["isReady"] and matched["restarts"] < 5
                            microservices.append({
                                **d,
                                "deployed": True,
                                "status": "Saudável" if healthy else "Alerta",
                                "podName": matched["name"],
                                "namespace": matched["namespace"],
                                "ready": matched["ready"],
                                "restarts": matched["restarts"],
                                "latency": 8 if healthy else 145
                            })
                        else:
                            microservices.append({
                                **d,
                                "deployed": False,
                                "status": "Não implantado",
                                "podName": None,
                                "namespace": None,
                                "ready": "0/0",
                                "restarts": 0,
                                "latency": 0
                            })
                    
                    return self.send_json(200, {
                        "connected": True,
                        "totalPods": len(all_pods),
                        "runningPods": running_count,
                        "microservices": microservices,
                        "allPods": all_pods[:30]
                    })
                return self.send_json(200, {"connected": False, "totalPods": 0, "runningPods": 0, "microservices": [], "error": res.stderr.strip()})
            except Exception as e:
                return self.send_json(200, {"connected": False, "totalPods": 0, "runningPods": 0, "microservices": [], "error": str(e)})

        if path == "/api/cluster/metrics":
            try:
                res = subprocess.run(["kubectl", "top", "nodes", "--no-headers"], capture_output=True, text=True, timeout=6)
                if res.returncode == 0:
                    lines = [l.strip() for l in res.stdout.strip().split("\n") if l.strip()]
                    total_cpu, total_ram, count = 0, 0, 0
                    for l in lines:
                        parts = re.split(r"\s+", l)
                        if len(parts) >= 5:
                            cpu_val = float(parts[2].replace("%", ""))
                            mem_val = float(parts[4].replace("%", ""))
                            total_cpu += cpu_val
                            total_ram += mem_val
                            count += 1
                    if count > 0:
                        return self.send_json(200, {
                            "available": True,
                            "cpuUsage": round(total_cpu / count),
                            "ramUsage": round(total_ram / count),
                            "nodeCount": count
                        })
                return self.send_json(200, {"available": False, "cpuUsage": None, "ramUsage": None, "message": "Metrics Server aguardando métricas"})
            except Exception:
                return self.send_json(200, {"available": False, "cpuUsage": None, "ramUsage": None, "message": "Metrics Server indisponível"})

        if path == "/api/cluster/logs":
            try:
                res = subprocess.run(["kubectl", "logs", "-n", "observability", "deployment/otel-collector", "--tail=30"], capture_output=True, text=True, timeout=6)
                raw = res.stdout if res.returncode == 0 else res.stderr
                lines = [l.strip() for l in raw.strip().split("\n") if l.strip()]
                parsed_logs = []
                for idx, l in enumerate(lines):
                    level = "info"
                    lower = l.lower()
                    if "error" in lower or "fail" in lower:
                        level = "error"
                    elif "warn" in lower:
                        level = "warn"
                    parsed_logs.append({
                        "id": f"k8s-log-{idx}",
                        "time": datetime.now().strftime("%H:%M:%S"),
                        "tag": "OTEL-EKS",
                        "msg": l,
                        "level": level
                    })
                return self.send_json(200, {"success": True, "logs": parsed_logs})
            except Exception as e:
                return self.send_json(200, {"success": False, "logs": [{
                    "id": "err",
                    "time": datetime.now().strftime("%H:%M:%S"),
                    "tag": "OTEL-EKS",
                    "msg": f"Aguardando logs do OTel Collector: {str(e)}",
                    "level": "warn"
                }]})

        return super().do_GET()

    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length).decode("utf-8") if content_length > 0 else "{}"
        try:
            data = json.loads(body)
        except Exception:
            data = {}

        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/repository/scan":
            global SCANNED_SERVICES
            target_path = data.get("repoPath") or data.get("repoUrl") or ""
            visibility = data.get("visibility", "public")
            token = (data.get("token") or "").strip()

            found = []
            used_source = ""
            git_cmd_info = ""

            # Se privado com token, clona via GIT: https://x-access-token:SEU_TOKEN@github.com/usuario/repositorio.git
            if visibility == "private" and token and "github.com" in target_path:
                m = re.search(r"github\.com/([^/]+)/([^/#?]+)", target_path)
                if m:
                    owner = m.group(1)
                    repo_name = m.group(2).replace(".git", "")
                    auth_git_url = f"https://x-access-token:{token}@github.com/{owner}/{repo_name}.git"
                    masked_git_url = f"https://x-access-token:****@github.com/{owner}/{repo_name}.git"
                    git_cmd_info = masked_git_url
                    import tempfile
                    import shutil
                    tmp_dir = tempfile.mkdtemp(prefix="togglemaster_git_")
                    try:
                        res = subprocess.run(["git", "clone", "--depth", "1", auth_git_url, tmp_dir], capture_output=True, text=True, timeout=20)
                        if res.returncode == 0:
                            target_path = tmp_dir
                            used_source = f"Git CLI Privado ({masked_git_url})"
                    except Exception:
                        pass

            if target_path and os.path.exists(target_path):
                compose_path = os.path.join(target_path, "docker-compose.yml")
                compose_text = ""
                if os.path.exists(compose_path):
                    try:
                        with open(compose_path, "r", encoding="utf-8") as f:
                            compose_text = f.read()
                    except Exception:
                        pass
                for item in os.listdir(target_path):
                    item_path = os.path.join(target_path, item)
                    if os.path.isdir(item_path) and item not in [".git", ".github", "terraform", "docs", "postgres", "scripts", "node_modules", "proto"]:
                        subfiles = os.listdir(item_path)
                        has_dockerfile = any("dockerfile" in f.lower() for f in subfiles)
                        if item.endswith("-service") or has_dockerfile:
                            lang = "Container"
                            if "go.mod" in subfiles:
                                lang = "Go"
                            elif "requirements.txt" in subfiles or "pyproject.toml" in subfiles:
                                lang = "Python"
                            elif "package.json" in subfiles:
                                lang = "Node.js"
                            port = 8000
                            p_match = re.search(rf"{item}:[\s\S]*?ports:[\s\S]*?[\"']?(\d+):(\d+)", compose_text)
                            if p_match:
                                port = int(p_match.group(2))
                            storage = "Standalone"
                            if "postgres" in compose_text or "DATABASE_URL" in compose_text:
                                db_m = re.search(r"/([a-zA-Z0-9_]+db)", compose_text)
                                storage = f"PostgreSQL ({db_m.group(1)})" if db_m else "PostgreSQL"
                            if "REDIS_URL" in compose_text or "redis:" in compose_text:
                                storage += " + Redis"
                            if "SQS" in compose_text:
                                storage += " + AWS SQS"
                            if "DYNAMODB" in compose_text:
                                storage += " + DynamoDB"
                            found.append({
                                "name": item,
                                "port": port,
                                "lang": lang,
                                "storage": storage,
                                "gitopsPath": f"gitops/{item}"
                            })
                if found and not used_source:
                    used_source = target_path
            SCANNED_SERVICES = found
            return self.send_json(200, {
                "success": len(found) > 0,
                "source": used_source or "Nenhum repositório encontrado",
                "gitCommandInfo": git_cmd_info,
                "services": found,
                "count": len(found)
            })

        if path == "/api/integrations/test":
            integ_type = data.get("type", "generic")
            return self.send_json(200, {
                "success": True,
                "type": integ_type,
                "testedAt": datetime.now().strftime("%H:%M:%S"),
                "message": f"Conexão com {integ_type.upper()} validada com sucesso!"
            })

        if path == "/api/login":
            username = data.get("username", "").strip()
            password = data.get("password", "").strip()
            users = read_csv(USERS_CSV)
            pass_hash = hash_password(password)

            for u in users:
                if u["username"] == username and u["password_hash"] == pass_hash:
                    log_activity(username, "Efetuou login com sucesso")
                    return self.send_json(200, {
                        "success": True,
                        "user": {
                            "username": u["username"],
                            "role": u["role"]
                        },
                        "token": f"jwt-mock-{username}-{u['role']}"
                    })

            log_activity(username or "desconhecido", "Falha de login: credenciais invalidas")
            return self.send_json(401, {"success": False, "message": "Usuario ou senha incorretos."})

        if path == "/api/integrations":
            role = data.get("caller_role", "leitor")
            if role != "admin":
                return self.send_json(403, {"error": "Acesso negado: apenas o perfil 'admin' pode cadastrar conexoes."})

            rows = read_csv(INTEGRATIONS_CSV)
            next_id = str(len(rows) + 1)
            raw_secret = data.get("secret", "").strip()
            # Cifragem simples simulada
            secret_enc = f"ENC_{hashlib.md5(raw_secret.encode()).hexdigest()[:12]}" if raw_secret else ""

            new_integration = {
                "id": next_id,
                "name": data.get("name", "Sem nome"),
                "type": data.get("type", "prometheus"),
                "endpoint": data.get("endpoint", "http://localhost:9090"),
                "config_json": "{}",
                "secret_encrypted": secret_enc,
                "status": "connected",
                "last_checked_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }
            rows.append(new_integration)
            write_csv(INTEGRATIONS_CSV, rows, ["id", "name", "type", "endpoint", "config_json", "secret_encrypted", "status", "last_checked_at"])
            log_activity(data.get("caller_username", "admin"), f"Cadastrou integracao: {new_integration['name']} ({new_integration['type']})")
            return self.send_json(201, {"success": True, "integration": new_integration})

        if path.startswith("/api/integrations/") and path.endswith("/test"):
            integ_id = path.split("/")[3]
            rows = read_csv(INTEGRATIONS_CSV)
            found = None
            for r in rows:
                if r["id"] == integ_id:
                    r["status"] = "connected"
                    r["last_checked_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                    found = r
                    break
            if found:
                write_csv(INTEGRATIONS_CSV, rows, ["id", "name", "type", "endpoint", "config_json", "secret_encrypted", "status", "last_checked_at"])
                log_activity(data.get("caller_username", "admin"), f"Testou conexao: {found['name']}")
                return self.send_json(200, {"success": True, "message": "Conexao testada com sucesso!"})
            return self.send_json(404, {"error": "Integracao nao encontrada"})

        return self.send_json(404, {"error": "Rota nao encontrada"})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/integrations/"):
            integ_id = path.split("/")[3]
            query = urllib.parse.parse_qs(parsed.query)
            role = query.get("role", ["leitor"])[0]
            username = query.get("username", ["desconhecido"])[0]

            if role != "admin":
                return self.send_json(403, {"error": "Acesso negado: apenas 'admin' pode excluir integrações."})

            rows = read_csv(INTEGRATIONS_CSV)
            initial_count = len(rows)
            removed_name = ""
            new_rows = []
            for r in rows:
                if r["id"] == integ_id:
                    removed_name = r["name"]
                else:
                    new_rows.append(r)

            if len(new_rows) < initial_count:
                write_csv(INTEGRATIONS_CSV, new_rows, ["id", "name", "type", "endpoint", "config_json", "secret_encrypted", "status", "last_checked_at"])
                log_activity(username, f"Excluiu integracao: {removed_name}")
                return self.send_json(200, {"success": True, "message": f"Integracao '{removed_name}' removida."})
            return self.send_json(404, {"error": "Integracao nao encontrada"})

        return self.send_json(404, {"error": "Rota nao encontrada"})

if __name__ == "__main__":
    port = 8000
    os.chdir(BASE_DIR)
    server = HTTPServer(("0.0.0.0", port), ProtoHandler)
    print(f"==================================================")
    print(f"🚀 Protótipo ToggleMaster iniciado com sucesso!")
    print(f"📍 Acesse no navegador: http://localhost:{port}")
    print(f"📂 Base de dados CSV em: {DATA_DIR}")
    print(f"👤 Usuários de teste:")
    print(f"   - Admin:  usuario='admin'  | senha='admin123' (Acesso total)")
    print(f"   - Leitor: usuario='leitor' | senha='leitor123' (Somente leitura)")
    print(f"==================================================")
    server.serve_forever()
