import json
import csv
import os

paths = [
    'C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/171/output.txt',
    'C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/192/output.txt',
    'C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/193/output.txt',
    'C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/194/output.txt'
]

all_tickets = []
for p in paths:
    if os.path.exists(p):
        with open(p, encoding='utf-8') as f:
            d = json.load(f)
            all_tickets.extend(d.get('tickets', []))

last_ticket_id = "3153856083"
last_ticket_props = {
    "closed_date": "2024-11-09T15:28:27.647Z",
    "content": "create a ticket",
    "createdate": "2024-08-26T23:10:58.848Z",
    "hs_lastmodifieddate": "2025-10-06T23:55:53.331Z",
    "hs_pipeline_stage": "4",
    "subject": "Bot-created issue"
}
all_tickets.append({"id": last_ticket_id, "properties": last_ticket_props})

csv_cols = ["Ticket Number", "Description", "Status", "Open Date", "Closed Date", "Last Updated"]
out_path = 'c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/prashant_tickets.csv'

with open(out_path, 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=csv_cols)
    writer.writeheader()
    for t in all_tickets:
        props = t.get('properties', {})
        status = "Closed" if props.get('hs_pipeline_stage') == "4" else "Open"
        
        subject = props.get('subject') or ""
        content = props.get('content') or ""
        desc = subject
        if content:
            desc += "\n" + content[:1000]
            
        writer.writerow({
            "Ticket Number": t.get('id', ''),
            "Description": desc,
            "Status": status,
            "Open Date": props.get('createdate', ''),
            "Closed Date": props.get('closed_date', ''),
            "Last Updated": props.get('hs_lastmodifieddate', '')
        })
print("Done writing CSV")

try:
    import pandas as pd
    df = pd.read_csv(out_path)
    df.to_excel(out_path.replace('.csv', '.xlsx'), index=False)
    print("Done writing XLSX")
except Exception as e:
    print("XLSX failed:", e)
