import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import hubspot from "@hubspot/api-client";
import dotenv from "dotenv";

dotenv.config();

// ─── HubSpot Client ──────────────────────────────────────────────────────────
const accessToken = process.env.HUBSPOT_ACCESS_TOKEN;
if (!accessToken) {
  console.error("Error: HUBSPOT_ACCESS_TOKEN is not set in .env file");
  process.exit(1);
}

const hubspotClient = new hubspot.Client({ accessToken });

// ─── Tool Definitions ────────────────────────────────────────────────────────
const TOOLS = [
  {
    name: "hubspot_list_tickets",
    description:
      "List support tickets from HubSpot Helpdesk with pagination. Returns ticket subject, status, priority, and other properties.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description:
            "Maximum number of tickets to return (default: 10, max: 100)",
          default: 10,
        },
        after: {
          type: "string",
          description: "Pagination cursor for fetching the next page of results",
        },
        properties: {
          type: "array",
          items: { type: "string" },
          description:
            "List of ticket properties to include (default: subject, content, hs_pipeline_stage, hs_ticket_priority, createdate, hs_lastmodifieddate, hubspot_owner_id)",
        },
      },
    },
  },
  {
    name: "hubspot_get_ticket",
    description:
      "Get a specific support ticket by its ID with full details including associations to contacts and companies.",
    inputSchema: {
      type: "object",
      properties: {
        ticketId: {
          type: "string",
          description: "The HubSpot ticket ID to retrieve",
        },
        properties: {
          type: "array",
          items: { type: "string" },
          description: "List of ticket properties to include in the result",
        },
      },
      required: ["ticketId"],
    },
  },
  {
    name: "hubspot_create_ticket",
    description:
      "Create a new support ticket in HubSpot Helpdesk. Requires at minimum a subject and pipeline stage.",
    inputSchema: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "The ticket subject/title",
        },
        content: {
          type: "string",
          description: "The ticket description/body content",
        },
        hs_pipeline: {
          type: "string",
          description:
            "Pipeline ID (use hubspot_list_pipelines to find available pipelines). Defaults to the default pipeline if not specified.",
        },
        hs_pipeline_stage: {
          type: "string",
          description:
            "Pipeline stage ID (use hubspot_list_pipelines to find available stages). Required.",
        },
        hs_ticket_priority: {
          type: "string",
          description: "Ticket priority: LOW, MEDIUM, or HIGH",
          enum: ["LOW", "MEDIUM", "HIGH"],
        },
        hubspot_owner_id: {
          type: "string",
          description: "HubSpot owner ID to assign the ticket to",
        },
        additionalProperties: {
          type: "object",
          description: "Any additional ticket properties as key-value pairs",
        },
      },
      required: ["subject", "hs_pipeline_stage"],
    },
  },
  {
    name: "hubspot_update_ticket",
    description:
      "Update an existing support ticket's properties (subject, status, priority, owner, etc.).",
    inputSchema: {
      type: "object",
      properties: {
        ticketId: {
          type: "string",
          description: "The HubSpot ticket ID to update",
        },
        properties: {
          type: "object",
          description:
            "Ticket properties to update as key-value pairs (e.g., subject, content, hs_pipeline_stage, hs_ticket_priority, hubspot_owner_id)",
        },
      },
      required: ["ticketId", "properties"],
    },
  },
  {
    name: "hubspot_delete_ticket",
    description:
      "Archive/delete a support ticket in HubSpot. This moves it to the recycling bin.",
    inputSchema: {
      type: "object",
      properties: {
        ticketId: {
          type: "string",
          description: "The HubSpot ticket ID to delete/archive",
        },
      },
      required: ["ticketId"],
    },
  },
  {
    name: "hubspot_search_tickets",
    description:
      "Search for support tickets using filters. Can search by subject, status, priority, owner, date range, and more.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Free-text search query to match against ticket content and subject",
        },
        filterGroups: {
          type: "array",
          description:
            'Advanced filter groups for precise filtering. Each group contains an array of filters with propertyName, operator (EQ, NEQ, GT, LT, GTE, LTE, CONTAINS_TOKEN, etc.), and value. Example: [{"filters": [{"propertyName": "hs_ticket_priority", "operator": "EQ", "value": "HIGH"}]}]',
          items: {
            type: "object",
            properties: {
              filters: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    propertyName: { type: "string" },
                    operator: { type: "string" },
                    value: { type: "string" },
                  },
                  required: ["propertyName", "operator", "value"],
                },
              },
            },
          },
        },
        sorts: {
          type: "array",
          description:
            'Sort results. Example: [{"propertyName": "createdate", "direction": "DESCENDING"}]',
          items: {
            type: "object",
            properties: {
              propertyName: { type: "string" },
              direction: {
                type: "string",
                enum: ["ASCENDING", "DESCENDING"],
              },
            },
          },
        },
        limit: {
          type: "number",
          description: "Maximum results to return (default: 10, max: 100)",
          default: 10,
        },
        after: {
          type: "string",
          description: "Pagination cursor",
        },
        properties: {
          type: "array",
          items: { type: "string" },
          description: "Ticket properties to include in results",
        },
      },
    },
  },
  {
    name: "hubspot_list_pipelines",
    description:
      "List all ticket pipelines and their stages. Use this to find valid pipeline IDs and stage IDs when creating or updating tickets.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

// ─── Default Properties ──────────────────────────────────────────────────────
const DEFAULT_TICKET_PROPERTIES = [
  "subject",
  "content",
  "hs_pipeline",
  "hs_pipeline_stage",
  "hs_ticket_priority",
  "hs_ticket_category",
  "createdate",
  "hs_lastmodifieddate",
  "hubspot_owner_id",
  "hs_resolution",
  "closed_date",
  "source_type",
];

// ─── Tool Handlers ───────────────────────────────────────────────────────────

async function handleListTickets(args) {
  const limit = Math.min(args.limit || 10, 100);
  const properties = args.properties || DEFAULT_TICKET_PROPERTIES;
  const after = args.after || undefined;

  const response = await hubspotClient.crm.tickets.basicApi.getPage(
    limit,
    after,
    properties
  );

  return {
    tickets: response.results.map((ticket) => ({
      id: ticket.id,
      properties: ticket.properties,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    })),
    paging: response.paging || null,
    total: response.results.length,
  };
}

async function handleGetTicket(args) {
  const { ticketId } = args;
  const properties = args.properties || DEFAULT_TICKET_PROPERTIES;

  const ticket = await hubspotClient.crm.tickets.basicApi.getById(
    ticketId,
    properties,
    undefined,
    ["contacts", "companies"]
  );

  return {
    id: ticket.id,
    properties: ticket.properties,
    associations: ticket.associations || {},
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

async function handleCreateTicket(args) {
  const {
    subject,
    content,
    hs_pipeline,
    hs_pipeline_stage,
    hs_ticket_priority,
    hubspot_owner_id,
    additionalProperties,
  } = args;

  const properties = {
    subject,
    hs_pipeline_stage,
    ...(content && { content }),
    ...(hs_pipeline && { hs_pipeline }),
    ...(hs_ticket_priority && { hs_ticket_priority }),
    ...(hubspot_owner_id && { hubspot_owner_id }),
    ...(additionalProperties || {}),
  };

  const response = await hubspotClient.crm.tickets.basicApi.create({
    properties,
  });

  return {
    id: response.id,
    properties: response.properties,
    createdAt: response.createdAt,
    message: `Ticket "${subject}" created successfully with ID ${response.id}`,
  };
}

async function handleUpdateTicket(args) {
  const { ticketId, properties } = args;

  const response = await hubspotClient.crm.tickets.basicApi.update(ticketId, {
    properties,
  });

  return {
    id: response.id,
    properties: response.properties,
    updatedAt: response.updatedAt,
    message: `Ticket ${ticketId} updated successfully`,
  };
}

async function handleDeleteTicket(args) {
  const { ticketId } = args;

  await hubspotClient.crm.tickets.basicApi.archive(ticketId);

  return {
    message: `Ticket ${ticketId} has been archived/deleted successfully`,
  };
}

async function handleSearchTickets(args) {
  const limit = Math.min(args.limit || 10, 100);
  const properties = args.properties || DEFAULT_TICKET_PROPERTIES;

  const searchRequest = {
    ...(args.query && { query: args.query }),
    ...(args.filterGroups && { filterGroups: args.filterGroups }),
    sorts: args.sorts || [
      { propertyName: "createdate", direction: "DESCENDING" },
    ],
    properties,
    limit,
    after: args.after ? parseInt(args.after) : 0,
  };

  const response =
    await hubspotClient.crm.tickets.searchApi.doSearch(searchRequest);

  return {
    tickets: response.results.map((ticket) => ({
      id: ticket.id,
      properties: ticket.properties,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    })),
    total: response.total,
    paging: response.paging || null,
  };
}

async function handleListPipelines() {
  const response =
    await hubspotClient.crm.pipelines.pipelinesApi.getAll("tickets");

  return {
    pipelines: response.results.map((pipeline) => ({
      id: pipeline.id,
      label: pipeline.label,
      displayOrder: pipeline.displayOrder,
      stages: pipeline.stages.map((stage) => ({
        id: stage.id,
        label: stage.label,
        displayOrder: stage.displayOrder,
        metadata: stage.metadata,
      })),
    })),
  };
}

// ─── MCP Server ──────────────────────────────────────────────────────────────

const server = new Server(
  {
    name: "hubspot-helpdesk",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case "hubspot_list_tickets":
        result = await handleListTickets(args || {});
        break;
      case "hubspot_get_ticket":
        result = await handleGetTicket(args);
        break;
      case "hubspot_create_ticket":
        result = await handleCreateTicket(args);
        break;
      case "hubspot_update_ticket":
        result = await handleUpdateTicket(args);
        break;
      case "hubspot_delete_ticket":
        result = await handleDeleteTicket(args);
        break;
      case "hubspot_search_tickets":
        result = await handleSearchTickets(args || {});
        break;
      case "hubspot_list_pipelines":
        result = await handleListPipelines();
        break;
      default:
        return {
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorMessage =
      error.response?.body?.message ||
      error.message ||
      "An unknown error occurred";
    const statusCode = error.response?.statusCode || error.code || "unknown";

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              error: errorMessage,
              statusCode,
              tool: name,
              hint:
                statusCode === 401
                  ? "Check your HUBSPOT_ACCESS_TOKEN — it may be invalid or expired."
                  : statusCode === 403
                    ? "Your private app may not have the required scopes. Add 'tickets' read/write scopes."
                    : statusCode === 404
                      ? "The requested resource was not found. Check the ticket/pipeline ID."
                      : undefined,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// ─── Start ───────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("HubSpot Helpdesk MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error starting server:", error);
  process.exit(1);
});
