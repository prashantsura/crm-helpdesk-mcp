import json
import re
from collections import defaultdict

with open('C:/Users/Prashant/.gemini/antigravity/brain/df93afd6-8491-4d90-8534-f09c1eb3a848/.system_generated/steps/14/output.txt') as f:
    d = json.load(f)

tickets = [t for t in d['tickets'] if t['id'] in [
    "303043174103", "303043174107", "303062642411", "303202995939", "292557591232", "298937591501", 
    "224783449818", "225207977719", "167196152532", "170394848999", "184756673233", "210816662238", 
    "199967331024", "202225897156", "203144367854", "204005658320", "169083301596", "28509042467", 
    "167580267218", "28365769143", "28427948603", "28509507868", "28391970335", "29240734889", 
    "29023752788", "29018762602", "29028697352", "28367184785"
]]
# also need all original tickets to find the primary again
all_open_tickets = [t for t in d['tickets'] if t['properties']['hs_pipeline_stage'] in ['1','2','3'] and t['properties']['hubspot_owner_id']=='324121280']

incident_groups = defaultdict(list)
for t in all_open_tickets:
    subject = t['properties']['subject']
    m = re.search(r'Incident\s+(\d+)', subject, re.IGNORECASE)
    if m:
        inc_id = m.group(1)
        incident_groups[inc_id].append(t)
    elif subject.strip() == 'Bot-created issue':
        incident_groups['Bot-created issue'].append(t)

updates = []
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
            if t['id'] != primary['id'] and t['id'] in [x['id'] for x in tickets]:
                orig_content = t['properties'].get('content') or ""
                new_content = orig_content + f"\n\n[Closed as duplicate of primary ticket ID: {primary['id']}]"
                updates.append({'ticketId': t['id'], 'content': new_content})

with open('c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/update_dupes.json', 'w') as f:
    json.dump(updates, f)
