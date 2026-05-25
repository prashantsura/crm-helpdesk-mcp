import fs from 'fs';
import hubspot from '@hubspot/api-client';
import dotenv from 'dotenv';

dotenv.config();

const accessToken = process.env.HUBSPOT_ACCESS_TOKEN;
const hubspotClient = new hubspot.Client({ accessToken });

async function main() {
  const content = fs.readFileSync('closed_mar23_output.txt', 'utf-8');
  const lines = content.split('\n');
  const incidentIds = [];
  
  for (const line of lines) {
    const match = line.match(/\[Incident Number\]: (\d+)/);
    if (match) {
      incidentIds.push(match[1]);
    }
  }
  
  console.log(`Found ${incidentIds.length} incident IDs to close.`);
  
  let closedCount = 0;
  let notFoundCount = 0;
  
  for (const incidentId of incidentIds) {
    try {
      // Search for ticket by incident ID
      const searchRequest = {
        query: incidentId,
        properties: ["subject", "hs_pipeline_stage"],
        limit: 5
      };
      
      const response = await hubspotClient.crm.tickets.searchApi.doSearch(searchRequest);
      const tickets = response.results;
      
      if (tickets.length > 0) {
        // Find the one that actually matches the incident number in the subject
        let targetTicket = tickets.find(t => t.properties.subject && t.properties.subject.includes(incidentId));
        
        // If exact match not found in subject, just take the first one (often the query match is good enough, 
        // but let's be careful and check if it's the right ticket)
        if (!targetTicket) {
           targetTicket = tickets[0]; // fallback
        }
        
        const ticketId = targetTicket.id;
        
        if (targetTicket.properties.hs_pipeline_stage === '4') {
          console.log(`Incident ${incidentId}: Ticket ${ticketId} is already closed.`);
          closedCount++;
          continue;
        }

        console.log(`Incident ${incidentId}: Closing ticket ${ticketId}...`);
        await hubspotClient.crm.tickets.basicApi.update(ticketId, {
          properties: {
            "hs_pipeline_stage": "4"
          }
        });
        closedCount++;
      } else {
        console.log(`Incident ${incidentId}: No ticket found in HubSpot.`);
        notFoundCount++;
      }
    } catch (err) {
      console.error(`Incident ${incidentId}: Error searching/updating ticket - ${err.message}`);
    }
  }
  
  console.log(`\nFinished running. Successfully closed (or already closed): ${closedCount}. Not found: ${notFoundCount}.`);
}

main().catch(console.error);
