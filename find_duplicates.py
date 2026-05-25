import json
import re
from collections import defaultdict

tickets = []
for filename in ['66/output.txt', '105/output.txt', '119/output.txt']:
    with open(rf'C:\Users\Prashant\.gemini\antigravity\brain\c06342dd-53bb-419f-bf1d-c648e7ebe20c\.system_generated\steps\{filename}', 'r') as f:
        data = json.load(f)
        tickets.extend(data['tickets'])

with open('hubspot_api_updates.json', 'r') as f:
    api_updates = json.load(f)
primary_ticket_ids = {u['ticketId'] for u in api_updates}

tickets_to_delete = []

for t in tickets:
    subject = t['properties']['subject']
    ticket_id = t['id']
    match = re.search(r'Incident (\d+)', subject, re.IGNORECASE)
    if match:
        crm_id = match.group(1)
        if ticket_id not in primary_ticket_ids:
            tickets_to_delete.append(ticket_id)

unique_deletes = list(set(tickets_to_delete))

with open('tickets_to_delete.json', 'w') as f:
    json.dump(unique_deletes, f, indent=2)

print(f"Found {len(unique_deletes)} duplicate tickets to archive.")
