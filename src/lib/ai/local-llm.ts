export {
  LOCAL_LLM_PRESETS,
  type LocalLlmConnectionTestResult,
  type LocalModelDiscoveryResult,
} from './local-llm/types';
export { discoverLocalLlmModels } from './local-llm/discovery';
export { callLocalLlm } from './local-llm/client';
export { computeDynamicOllamaNumCtx } from './local-llm/ollama-fast';
export { testLocalLlmConnection } from './local-llm/connection-test';
