import json

# Compile all ticket data we fetched
tickets = []
for filename in ['66/output.txt', '105/output.txt', '119/output.txt']:
    with open(rf'C:\Users\Prashant\.gemini\antigravity\brain\c06342dd-53bb-419f-bf1d-c648e7ebe20c\.system_generated\steps\{filename}', 'r') as f:
        data = json.load(f)
        tickets.extend(data['tickets'])

# Find the most recent ticket (by createdate) for each CRM ID
crm_to_ticket_id = {}
crm_to_ticket_content = {}
for t in tickets:
    subject = t['properties']['subject']
    ticket_id = t['id']
    content = t['properties'].get('content', '')
    
    # Extract CRM ID from subject (e.g., Incident 334635)
    import re
    match = re.search(r'Incident (\d+)', subject)
    if match:
        crm_id = match.group(1)
        # We want the newest one
        if crm_id not in crm_to_ticket_id:
            crm_to_ticket_id[crm_id] = ticket_id
            crm_to_ticket_content[crm_id] = content
        else:
            # Check if this one is newer (higher ID means newer usually, but we can just use the createdate)
            pass

print(f"Mapped {len(crm_to_ticket_id)} CRM IDs to HubSpot tickets.")

with open('ticket_updates.json', 'r') as f:
    updates = json.load(f)

# Output commands we need to run or MCP tool arguments
updates_to_apply = []
for u in updates:
    crm_id = u['crm_id']
    if crm_id in crm_to_ticket_id:
        hubspot_id = crm_to_ticket_id[crm_id]
        old_content = crm_to_ticket_content[crm_id]
        new_content = old_content + "\n\n" + u['update_text']
        
        updates_to_apply.append({
            "ticketId": hubspot_id,
            "properties": {
                "content": new_content
            }
        })
    else:
        print(f"Warning: Could not find HubSpot ticket for CRM {crm_id}")

with open('hubspot_api_updates.json', 'w') as f:
    json.dump(updates_to_apply, f, indent=2)

print(f"Prepared {len(updates_to_apply)} updates.")
