import type { DatabaseSync } from 'node:sqlite';
import { McpServer, WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { GRIMOIRE_VERSION, INSTANCE_NAME } from '$app/env/private';
import type { SourceScope } from '../api-keys';
import { database } from '../db';
import { parseGrimoireId } from '../grimoire-id';
import { log } from '../log';
import { SERVER_FAILED, markdownResponse, scopeForRequest, unauthorizedResponse } from './http';
import {
	agentInstructions,
	agentQuery,
	idNotFound,
	indexSource,
	listVisibleSources,
	readById,
	type OperationResult
} from './operations';

/**
 * Runs a tool's operation. An unexpected error is logged and answered with the same neutral text
 * as over HTTP; left to the MCP SDK, its raw message would go to the agent and nowhere else.
 */
function toolResult(tool: string, operation: () => OperationResult) {
	let result: OperationResult;
	try {
		result = operation();
	} catch (error) {
		log.error({ err: error }, `MCP tool ${tool} failed`);
		result = { found: false, markdown: SERVER_FAILED };
	}
	return { content: [{ type: 'text' as const, text: result.markdown }], isError: !result.found };
}

/** An MCP server offering the agent operations within one API key's scope. */
export function createMcpServer(
	db: DatabaseSync,
	{ scope, keyId }: { scope: SourceScope; keyId?: number },
	name: string
): McpServer {
	const server = new McpServer(
		{ name, version: GRIMOIRE_VERSION },
		{ instructions: agentInstructions(name) }
	);
	server.registerTool(
		'sources',
		{
			description:
				'Lists the documentation sources you may read, each with its slug and short description. The slug names the source in the other tools.'
		},
		() => toolResult('sources', () => listVisibleSources(db, scope))
	);
	server.registerTool(
		'index',
		{
			description:
				'Lists every page and section of one source, as titles with the IDs `read` takes, without their text. The list of a large source is long; to find a topic, a query returns less.',
			inputSchema: z.object({ source: z.string().describe('Slug of the source') })
		},
		({ source }) => toolResult('index', () => indexSource(db, source, scope))
	);
	server.registerTool(
		'query',
		{
			description:
				'Searches all sources, or the given ones, by keyword and returns the best matching sections with their IDs, within a token budget. Hits beyond the budget are listed by ID only.',
			inputSchema: z.object({
				query: z
					.string()
					.trim()
					.min(1)
					.describe('Question or keywords; cut to 500 characters, the 16 longest words count'),
				sources: z
					.array(z.string())
					.optional()
					.describe(
						'Slugs of the sources to search; all when left out. An unknown slug is an error'
					),
				tokens: z
					.number()
					.int()
					.positive()
					.optional()
					.describe('Token budget of the answer, default 3000')
			})
		},
		(options) => toolResult('query', () => agentQuery(db, options, scope, keyId))
	);
	server.registerTool(
		'read',
		{
			description:
				'Returns the Markdown of a whole page (`source/page`) or of one section (`source/page#anchor`). There is no token budget, so a long page comes back whole.',
			inputSchema: z.object({
				id: z.string().describe('ID as another tool returned it, without `.md`')
			})
		},
		({ id }) =>
			toolResult('read', () => {
				const location = parseGrimoireId(id);
				return location ? readById(db, location, scope) : idNotFound(id);
			})
	);
	return server;
}

/**
 * Answers an MCP request over Streamable HTTP. Stateless: every request gets its own server
 * and transport, so nothing is kept between requests and a revoked key stops working at once.
 */
export async function mcpResponse(request: Request): Promise<Response> {
	try {
		const db = database();
		const result = scopeForRequest(db, request);
		if (!result) return unauthorizedResponse();
		let parsedBody: unknown;
		try {
			parsedBody = JSON.parse(await request.text());
		} catch {
			return jsonRpcError(-32700, 'Parse error: Invalid JSON');
		}
		// The transport runs up to 100 batched calls in a row on the only thread; the limits of a
		// single query bound what one request costs only while a request holds one message.
		if (Array.isArray(parsedBody) && parsedBody.length > 1) {
			return jsonRpcError(-32600, 'Invalid Request: send one message per request, not a batch');
		}
		const transport = new WebStandardStreamableHTTPServerTransport({
			sessionIdGenerator: undefined,
			enableJsonResponse: true
		});
		await createMcpServer(db, result, INSTANCE_NAME).connect(transport);
		return await transport.handleRequest(request, { parsedBody });
	} catch (error) {
		log.error({ err: error }, `${request.method} ${new URL(request.url).pathname} failed`);
		return markdownResponse(SERVER_FAILED, 500);
	}
}

/** A JSON-RPC error answered with 400, as the transport answers a message it cannot take. */
function jsonRpcError(code: number, message: string): Response {
	return Response.json({ jsonrpc: '2.0', error: { code, message }, id: null }, { status: 400 });
}
