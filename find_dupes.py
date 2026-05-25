import json
import re
from collections import defaultdict

d = json.load(open('C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/14/output.txt'))
tickets = [t for t in d['tickets'] if t['properties']['hs_pipeline_stage'] in ['1','2','3'] and t['properties']['hubspot_owner_id']=='324121280']

incident_groups = defaultdict(list)
for t in tickets:
    subject = t['properties']['subject']
    m = re.search(r'Incident\s+(\d+)', subject, re.IGNORECASE)
    if m:
        inc_id = m.group(1)
        incident_groups[inc_id].append(t)
    elif subject.strip() == 'Bot-created issue':
        incident_groups['Bot-created issue'].append(t)

to_close = []
for inc_id, group_tickets in incident_groups.items():
    if len(group_tickets) > 1:
        group_tickets.sort(key=lambda x: x['properties']['createdate'])
        primary = None
        for t in group_tickets:
            if "opened for" in t['properties']['subject'].lower():
                primary = t
                break
        if not primary:
            primary = group_tickets[0]
        
        for t in group_tickets:
            if t['id'] != primary['id']:
                to_close.append(t['id'])

with open('c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/dupes.json', 'w') as f:
    json.dump(to_close, f)
