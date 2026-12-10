import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerTools } from './webmcp.js';

const TOOL = {
  name: 'demoTool',
  description: 'Demo',
  inputSchema: { type: 'object', properties: {} },
  annotations: { readOnlyHint: true },
  execute: async () => ({ ok: true }),
};

/** Minimal fake runtime: stores tools by name, supports unregisterTool and abort signals. */
function fakeModelContext() {
  const tools = new Map();
  return {
    tools,
    registerTool(tool, options = {}) {
      tools.set(tool.name, tool);
      options.signal?.addEventListener('abort', () => tools.delete(tool.name));
    },
    unregisterTool(name) {
      tools.delete(name);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('registerTools', () => {
  it('is a no-op without a WebMCP runtime', () => {
    vi.stubGlobal('navigator', {});
    const unregister = registerTools([TOOL]);
    expect(() => unregister()).not.toThrow();
  });

  it('registers on navigator.modelContext and leaves zero tools after unregister', () => {
    const modelContext = fakeModelContext();
    vi.stubGlobal('navigator', { modelContext });
    const unregister = registerTools([TOOL]);
    expect([...modelContext.tools.keys()]).toEqual(['demoTool']);
    unregister();
    expect(modelContext.tools.size).toBe(0);
  });

  it('prefers document.modelContext when present', () => {
    const documentContext = fakeModelContext();
    const navigatorContext = fakeModelContext();
    vi.stubGlobal('document', { modelContext: documentContext });
    vi.stubGlobal('navigator', { modelContext: navigatorContext });
    registerTools([TOOL])();
    expect(navigatorContext.tools.size).toBe(0);
    expect(documentContext.tools.size).toBe(0);
  });

  it('survives a StrictMode-style register, unregister, register cycle without duplicates', () => {
    const modelContext = fakeModelContext();
    vi.stubGlobal('navigator', { modelContext });
    registerTools([TOOL])();
    const unregister = registerTools([TOOL]);
    expect(modelContext.tools.size).toBe(1);
    unregister();
    expect(modelContext.tools.size).toBe(0);
  });

  it('returns a thrown tool error as MCP isError content so the agent can read the reason', async () => {
    const modelContext = fakeModelContext();
    vi.stubGlobal('navigator', { modelContext });
    registerTools([
      {
        ...TOOL,
        execute: async () => {
          throw new Error('Action canceled by user');
        },
      },
    ]);
    const result = await modelContext.tools.get('demoTool').execute({});
    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Action canceled by user' }] });
  });

  it('wraps the tool result as MCP text content', async () => {
    const modelContext = fakeModelContext();
    vi.stubGlobal('navigator', { modelContext });
    registerTools([TOOL]);
    const result = await modelContext.tools.get('demoTool').execute({});
    expect(result).toEqual({ content: [{ type: 'text', text: JSON.stringify({ ok: true }) }] });
  });
});
