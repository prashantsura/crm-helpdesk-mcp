import json
import subprocess

with open('hubspot_api_updates.json', 'r') as f:
    updates_to_apply = json.load(f)

print("Updates to apply:")
for u in updates_to_apply:
    ticket_id = u['ticketId']
    content = u['properties']['content']
    print(f"Ticket ID: {ticket_id}")
    print(content.split("Update based on GEYSER-CRM-JIRA spreadsheet:")[-1].strip())
    print("-" * 40)
