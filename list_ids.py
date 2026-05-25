import json

with open("ticket_updates.json", "r") as f:
    updates = json.load(f)

for u in updates:
    print(f"{u['crm_id']}")
