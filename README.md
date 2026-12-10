# SprintPlanner AI Agent with Sentry Agent Tracing

A TypeScript-based Agile Sprint Planner AI Agent built using the **Vercel AI SDK**, **Google Gemini**, and **Sentry Agent Tracing (`@sentry/node`)**.

## Features
- **Multi-Step Tool Execution:** Fetches pending Jira backlog tasks (`fetchJiraBacklog`) and calculates team sprint capacity (`calculateSprintCapacity`).
- **End-to-End Agent Observability:** Instrumented with `Sentry.startSpan` and `Sentry.vercelAIIntegration()` to monitor LLM calls, tool latency, token usage, and errors.
- **Trace-Driven Optimization:** Reduced root agent execution latency by **~46%** (from `12.26s` to `6.64s`) by identifying an uncached API bottleneck in Sentry Traces and adding an in-memory cache (`backlog.cache.lookup`).

## Quick Start
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your keys:
   ```bash
   cp .env.example .env
   ```
3. Run the agent:
   ```bash
   npx tsx agent.ts
   ```
