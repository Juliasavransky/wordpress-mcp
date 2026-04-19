#!/usr/bin/env node

import axios from "axios";
import http from "http";

// WordPress Configuration
const WP_CONFIG = {
  siteUrl: "https://havaya-gems.com",
  username: "savranskyj@gmail.com",
  password: process.env.WP_PASSWORD || "",
};

// Create axios instance with auth
const createWPClient = () => {
  const auth = Buffer.from(`${WP_CONFIG.username}:${WP_CONFIG.password}`).toString("base64");
  
  return axios.create({
    baseURL: `${WP_CONFIG.siteUrl}/wp-json/wp/v2`,
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
  });
};

// Create HTTP server
const server = http.createServer(async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Parse incoming data
  let body = "";
  req.on("data", (chunk) => {
    body += chunk.toString();
  });

  req.on("end", async () => {
    try {
      const message = JSON.parse(body);
      const response = await handleMCPMessage(message);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(response));
    } catch (error) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32700, message: "Parse error" }
      }));
    }
  });
});

// Handle MCP messages
async function handleMCPMessage(message) {
  const { jsonrpc, id, method, params } = message;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: "wordpress-mcp",
          version: "1.0.0"
        }
      }
    };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "get_posts",
            description: "Get all WordPress posts",
            inputSchema: {
              type: "object",
              properties: {
                per_page: { type: "number" },
                page: { type: "number" },
              }
            }
          },
          {
            name: "get_post",
            description: "Get a specific post by ID",
            inputSchema: {
              type: "object",
              properties: { id: { type: "number" } },
              required: ["id"]
            }
          },
          {
            name: "create_post",
            description: "Create a new post",
            inputSchema: {
              type: "object",
              properties: {
                title: { type: "string" },
                content: { type: "string" },
                status: { type: "string" }
              },
              required: ["title", "content"]
            }
          },
          {
            name: "update_post",
            description: "Update a post",
            inputSchema: {
              type: "object",
              properties: {
                id: { type: "number" },
                title: { type: "string" },
                content: { type: "string" }
              },
              required: ["id"]
            }
          },
          {
            name: "delete_post",
            description: "Delete a post",
            inputSchema: {
              type: "object",
              properties: { id: { type: "number" } },
              required: ["id"]
            }
          },
          {
            name: "test_connection",
            description: "Test WordPress connection",
            inputSchema: { type: "object", properties: {} }
          }
        ]
      }
    };
  }

  if (method === "tools/call") {
    return await handleToolCall(id, params.name, params.arguments);
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: "Method not found" }
  };
}

// Handle tool calls
async function handleToolCall(id, name, args) {
  try {
    const wp = createWPClient();

    switch (name) {
      case "test_connection": {
        const response = await wp.get("/users/me");
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: `✅ Connected as ${response.data.username}` }]
          }
        };
      }

      case "get_posts": {
        const params = { per_page: args?.per_page || 10, page: args?.page || 1 };
        const response = await wp.get("/posts", { params });
        const posts = response.data.map(p => ({
          id: p.id,
          title: p.title.rendered,
          status: p.status
        }));
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(posts, null, 2) }] }
        };
      }

      case "get_post": {
        const response = await wp.get(`/posts/${args.id}`);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{
              type: "text",
              text: JSON.stringify({
                id: response.data.id,
                title: response.data.title.rendered,
                content: response.data.content.rendered,
                status: response.data.status
              }, null, 2)
            }]
          }
        };
      }

      case "create_post": {
        const response = await wp.post("/posts", {
          title: args.title,
          content: args.content,
          status: args.status || "draft"
        });
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: `✅ Post created! ID: ${response.data.id}` }] }
        };
      }

      case "update_post": {
        const postData = {};
        if (args.title) postData.title = args.title;
        if (args.content) postData.content = args.content;
        await wp.post(`/posts/${args.id}`, postData);
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: `✅ Post ${args.id} updated!` }] }
        };
      }

      case "delete_post": {
        await wp.delete(`/posts/${args.id}`);
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: `✅ Post deleted!` }] }
        };
      }

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Unknown tool: ${name}` }
        };
    }
  } catch (error) {
    return {
      jsonrpc: "2.0",
      id,
      error: {
        code: -32603,
        message: error.response?.data?.message || error.message
      }
    };
  }
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.error(`WordPress MCP Server listening on http://localhost:${PORT}`);
});