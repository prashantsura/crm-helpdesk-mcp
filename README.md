# CRM Helpdesk Integration Engine & Model Context Protocol (MCP) Middleware Server 🎫🔗

A highly modular and performant **Model Context Protocol (MCP)** integration server designed to unify, manage, and automate enterprise helpdesk support workflows. Built using Node.js, the official CRM REST API clients, and the Model Context Protocol SDK, this server acts as an intelligent intermediary, enabling AI assistants and automation runtimes to perform secure CRUD operations on live support tickets.

---

## 🌟 Key Capabilities & Features

*   **Model Context Protocol (MCP) Native**: Implements the standardized MCP spec for seamless tool mapping inside AI environments like Claude Desktop, Antigravity, or custom LLM frameworks.
*   **Complete Ticket Management Lifecycle**: Provides secure, authenticated endpoints for creating, retrieving, updating, searching, and deleting helpdesk support tickets.
*   **Intelligent Duplicate Incident Resolver**: Includes automated Python analytics components to inspect bulk ticket logs, identify duplicate/bot-created tickets using regex-based group matching, and trigger auto-resolution workflows.
*   **Analytical Exporters**: Features ticket export pipelines that parse raw diagnostic ticket logs and compile structured, analytics-ready CSV and Excel spreadsheets for business intelligence reports.
*   **Operational Pipeline Controls**: Houses custom Node.js modules for high-throughput batch operations (e.g., auto-closing resolved incidents in chunks).
*   **Hardened Security & Env Decoupling**: Utilizes robust `.gitignore` protections and `.env` templates to ensure sensitive customer support payloads and personal API access tokens are never exposed.

---

## 📂 Repository Structure

*   [`index.js`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/index.js): Core MCP server initializing tools, schema mappings, and routing requests to the CRM API client.
*   [`find_dupes.py`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/find_dupes.py): Incident group matching script that identifies duplicate support logs.
*   [`export_tickets.py`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/export_tickets.py): Ticket log formatting utility that transforms raw dumps into standard business formats (`.csv`/`.xlsx`).
*   [`close_50_tickets.js`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/close_50_tickets.js): Batch processing utility executing high-speed, parallel REST requests to bulk-close resolved tickets.
*   [`package.json`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/package.json): Handles Node.js package manifests and daemon scripts.
*   [`.gitignore`](file:///c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/.gitignore): Hardened security configuration ensuring credentials and ticket databases remain strictly local.

---

## ⚙️ Configuration & Setup

### 1. Installation
Install JavaScript dependencies:
```bash
npm install
```

Install Python analysis prerequisites (if using analytics modules):
```bash
pip install pandas openpyxl
```

### 2. Environment Configurations
Configure your private CRM access tokens. Duplicate the environment template and insert your token:
```bash
cp .env.example .env
```
Inside `.env`:
```env
HUBSPOT_ACCESS_TOKEN=your-private-app-token-here
```

### 3. Execution
To run the MCP server in standard I/O mode:
```bash
npm start
```

---

## 🛠️ MCP Integration Settings
To bind this server to your local Claude Desktop or Antigravity client configuration, insert the server block into your global `mcpServers` JSON settings file:

```json
{
  "mcpServers": {
    "crm-helpdesk-mcp": {
      "command": "node",
      "args": ["c:/Users/Prashant/Documents/AI/Code/hubspot_helpdesk/index.js"],
      "env": {
        "HUBSPOT_ACCESS_TOKEN": "your-access-token-here"
      }
    }
  }
}
```
