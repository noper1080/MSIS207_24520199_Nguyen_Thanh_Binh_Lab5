/**
 * Single WebMCP adapter. The API differs between the slides (`navigator.modelContext`)
 * and the current W3C/Chrome draft (`document.modelContext`), so all access goes through here.
 */

/** The page's WebMCP runtime, or null when the browser has none. */
export function getModelContext() {
  return globalThis.document?.modelContext ?? globalThis.navigator?.modelContext ?? null;
}

/** Wraps a tool's plain result as MCP text content. */
function toToolResult(result) {
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
}

/**
 * Runs a tool and turns a thrown Error (invalid input, "Action canceled by user") into an MCP
 * `isError` result: the agent sees the reason instead of a generic "Tool execution failed".
 */
async function runTool(tool, input, client) {
  try {
    return toToolResult(await tool.execute(input ?? {}, client));
  } catch (err) {
    return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
  }
}

/**
 * Registers tools and returns `unregister()`. Without a runtime this is a silent no-op.
 * @param {Array<{ name: string, description: string, inputSchema: object, annotations: object,
 *   execute: (input: object, client?: object) => Promise<unknown> }>} tools
 * @returns {() => void}
 */
export function registerTools(tools) {
  const modelContext = getModelContext();
  if (typeof modelContext?.registerTool !== 'function') return () => {};

  const controller = new AbortController();
  const registrations = tools.map((tool) => ({
    name: tool.name,
    handle: modelContext.registerTool(
      {
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
        execute: (input, client) => runTool(tool, input, client),
      },
      { signal: controller.signal },
    ),
  }));

  return () => {
    // Abort-signal runtimes drop the tools here; the explicit calls cover older runtimes.
    controller.abort();
    for (const { name, handle } of registrations) {
      try {
        if (typeof handle?.unregister === 'function') handle.unregister();
        else modelContext.unregisterTool?.(name);
      } catch {
        // Already removed by the abort signal.
      }
    }
  };
}
