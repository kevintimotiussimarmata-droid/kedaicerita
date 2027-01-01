from __future__ import annotations
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def read_json(path: Path): return json.loads(path.read_text(encoding="utf-8"))
def main() -> int:
    issues=[]
    for path in (ROOT/".ai").rglob("*.json"):
        try: read_json(path)
        except Exception as exc: issues.append(f"invalid JSON {path.relative_to(ROOT)}: {exc}")
    rules=read_json(ROOT/".ai/manifests/rules.json").get("rules",[])
    sm=read_json(ROOT/".ai/manifests/skills.json")
    agents=read_json(ROOT/".ai/manifests/agents.json").get("agents",[])
    install=read_json(ROOT/".ai/manifests/install.json")
    knowledge=read_json(ROOT/".ai/manifests/knowledge.json")
    for section in ("durable_memory","guides","context"):
        for item in knowledge.get(section,[]):
            if not (ROOT/item["path"]).exists(): issues.append("missing "+section+" knowledge path: "+item["path"])
    if not (ROOT/"AI-PSYCHIATRY-LICENSE").is_file(): issues.append("upstream MIT license missing")
    for rule in rules:
        if not (ROOT/rule["path"]).is_file(): issues.append(f"missing rule: {rule['path']}")
    for section in ("skills","plugin_skills"):
        for skill in sm.get(section,[]):
            if not (ROOT/skill["path"]).is_file(): issues.append(f"missing {section} entry: {skill['path']}")
    for agent in agents:
        if not (ROOT/agent["path"]).is_file(): issues.append(f"missing agent adapter: {agent['path']}")
    for adapter in install.get("adapters",[]):
        if not (ROOT/adapter).is_file(): issues.append(f"missing install adapter: {adapter}")
    required=(".ai/","skills/","scripts/",".codex/","AGENTS.md","CODEX.md")
    lines=(ROOT/".assetsignore").read_text(encoding="utf-8").splitlines()
    for item in required:
        if item not in lines: issues.append(f"Worker asset exclusion missing: {item}")
    owner=(ROOT/"AGENTS.md").read_text(encoding="utf-8")
    for phrase in ("Kerjakan hanya yang diperintahkan","Jangan menonaktifkan fitur","persetujuan klien","isolasi preview"):
        if phrase not in owner: issues.append(f"repository owner instruction lost: {phrase}")
    if not install.get("repository_runtime",{}).get("clinical_runtime_integration") is False:
        issues.append("clinical runtime integration must remain disabled")
    if issues:
        print("\n".join(f"FAIL: {item}" for item in issues)); return 1
    print(f"AI framework validation passed: {len(rules)} rules, {len(sm.get('skills',[]))} operational skills, {len(sm.get('plugin_skills',[]))} plugin references, {len(agents)} adapters.")
    print("Worker asset exclusions and repository owner constraints verified."); return 0
if __name__=="__main__": raise SystemExit(main())
