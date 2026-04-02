import type { ContextBudgetPlan } from "./types.js";

export function createDefaultBudgetPlan(): ContextBudgetPlan {
  return {
    token_budget_total: 16000,
    token_budget_system: 1800,
    token_budget_instructions: 1400,
    token_budget_structured_context: 3200,
    token_budget_retrieval_context: 4000,
    token_budget_examples: 1200,
    token_budget_response: 4400,
  };
}
