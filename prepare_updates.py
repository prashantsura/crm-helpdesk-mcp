import openpyxl
import json
import urllib.request
import urllib.parse
import os

# 1. Read spreadsheet data
wb = openpyxl.load_workbook(r'C:\Users\Prashant\Documents\Geyser Data\Support Tickets\Incidents\GEYSER-CRM-JIRA Cross reference.xlsx')
ws = wb.active

headers = [cell.value for cell in ws[1]]
crm_data = {}

for row in ws.iter_rows(min_row=2, values_only=True):
    if not row[0]: continue
    crm_id = str(row[0]).strip()
    data = {}
    for col_idx, val in enumerate(row):
        if val is not None:
            header = headers[col_idx] if col_idx < len(headers) and headers[col_idx] else f"Col{col_idx+1}"
            data[header] = val
    crm_data[crm_id] = data

print(f"Loaded {len(crm_data)} records from spreadsheet")

# 2. Get all tickets from HubSpot
# We will use the MCP server by calling hubspot_search_tickets to find tickets for each CRM ID
# Since we are in an agent, we will just print out the commands we need to run or the MCP tool calls we should make

print("Generating MCP calls...")
updates = []
for crm_id, data in crm_data.items():
    # Construct update note
    update_text = f"Update based on GEYSER-CRM-JIRA spreadsheet:\n"
    if 'JIRA' in data and data['JIRA']:
        update_text += f"- JIRA: {data['JIRA']}\n"
    if 'Action' in data and data['Action']:
        update_text += f"- Action: {data['Action']}\n"
    
    # Check components
    for comp in ['VAIL', 'BlackPearl', 'LIBRARY']:
        if comp in data and data[comp]:
            update_text += f"- {comp}: {data[comp]}\n"
            
    updates.append({
        "crm_id": crm_id,
        "update_text": update_text
    })

with open("ticket_updates.json", "w") as f:
    json.dump(updates, f, indent=2)

print("Wrote ticket_updates.json")
