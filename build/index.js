#!/usr/bin/env node
// src/index.ts
import 'dotenv/config';
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerTools } from "./tools/tools.js";
import express from "express";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
const server = new McpServer({ name: "weather-stock", version: "1.0.0" });
registerTools(server);
// Check if running in stdio mode
const mode = process.env.MODE || 'stdio';
if (mode === 'stdio') {
    // stdio mode
    const transport = new StdioServerTransport();
    server.connect(transport).catch(console.error);
}
else {
    // HTTP/SSE mode (original code)
    const app = express();
    app.use(express.json());
    const transports = {};
    app.post('/mcp', async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            if (sessionId && transports[sessionId]) {
                const transport = transports[sessionId];
                await transport.handlePostMessage(req, res, req.body);
                return;
            }
            res.status(400).json({
                jsonrpc: '2.0',
                error: { code: -32000, message: 'Bad Request: invalid session ID.' },
                id: null,
            });
        }
        catch (err) {
            console.error('MCP error:', err);
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: { code: -32603, message: 'Internal server error' },
                    id: null,
                });
            }
        }
    });
    app.get('/sse', async (req, res) => {
        const transport = new SSEServerTransport('/mcp', res);
        transports[transport.sessionId] = transport;
        await server.connect(transport);
    });
    app.get('/.well-known/mcp/health', (_req, res) => {
        res.status(200).json({
            jsonrpc: '2.0',
            result: { status: 'ok' },
            id: null,
        });
    });
    const PORT = process.env.PORT ? Number(process.env.PORT) : 3333;
    app.listen(PORT, () => console.log(`🚀 MCP server listening on :${PORT}`));
}
