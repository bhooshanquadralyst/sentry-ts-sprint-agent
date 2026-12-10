import "./instrument";
import * as Sentry from "@sentry/node";
import { generateText, tool, stepCountIs } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";

type BacklogTask = {
  id: string;
  title: string;
  points: number;
};

const backlogCache = new Map<string, BacklogTask[]>([
  [
    "ANG",
    [
      { id: "ANG-101", title: "Auth Guard Refactor", points: 5 },
      { id: "ANG-102", title: "RxJS Memory Leak Fix", points: 8 },
      { id: "ANG-103", title: "Dashboard Lazy Loading", points: 3 },
    ],
  ],
]);

async function runSprintAgent(userPrompt: string) {
  return await Sentry.startSpan(
    {
      name: "SprintPlannerAgent.run",
      op: "ai.agent",
      attributes: {
        "ai.agent.name": "SprintPlannerAgent",
        "ai.prompt": userPrompt,
      },
    },
    async () => {
      const { text, steps } = await generateText({
        model: google("gemini-3.5-flash-lite"),
        experimental_telemetry: {
          isEnabled: true,
          functionId: "sprint-planner-workflow",
        },
        system:
          "You are an Agile Sprint Assistant. Fetch the backlog, calculate sprint capacity, and reply in 4 short bullet points.",
        prompt: userPrompt,
        stopWhen: stepCountIs(5),
        tools: {
          fetchJiraBacklog: tool({
            description: "Fetches pending tasks and story points from backlog",
            inputSchema: z.object({
              projectKey: z.string().describe("Project key like FE or ANG"),
            }),
            execute: async ({ projectKey }) => {
              return Sentry.startSpan(
                {
                  name: "backlog.cache.lookup",
                  op: "cache.get",
                  attributes: {
                    "cache.key": projectKey,
                  },
                },
                (span) => {
                  const cachedTasks = backlogCache.get(projectKey);
                  span.setAttribute("cache.hit", Boolean(cachedTasks));
                  return {
                    projectKey,
                    tasks: cachedTasks ?? [],
                  };
                }
              );
            },
          }),
          calculateSprintCapacity: tool({
            description: "Calculates if tasks fit in the team sprint capacity",
            inputSchema: z.object({
              totalPoints: z.number(),
              developersCount: z.number(),
            }),
            execute: async ({ totalPoints, developersCount }) => {
              const capacity = developersCount * 8;
              return {
                totalPoints,
                teamCapacity: capacity,
                canComplete: totalPoints <= capacity,
                bufferPoints: capacity - totalPoints,
              };
            },
          }),
        },
      });

      console.log("\n=== AGENT FINAL RESPONSE ===\n");
      console.log(text);
      console.log(`\nTotal Tool Steps Executed: ${steps.length}`);
    }
  );
}

async function main() {
  try {
    await runSprintAgent(
      "Check the backlog for project ANG and tell me if 2 developers can finish all tasks in this sprint."
    );
  } catch (err) {
    Sentry.captureException(err);
    console.error("Agent Error:", err);
  } finally {
    await Sentry.close(5000);
  }
}

main();
