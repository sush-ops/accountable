import json
import sys

data = json.load(sys.stdin)
file_path = data.get("tool_input", {}).get("file_path", "")

# Block any direct edit to .env files
if file_path == ".env" or file_path.endswith("/.env") or file_path.endswith("\\.env"):
    print(f"Blocked: direct edits to .env are not allowed (path: {file_path})", file=sys.stderr)
    sys.exit(2)

sys.exit(0)
