import OpenAI from "openai";
import { createInterface } from "readline";

const client = new OpenAI({
	apiKey: "",
});

const rl = createInterface({
	input: process.stdin,
	output: process.stdout,
});

const tools: OpenAI.ChatCompletionTool[] = [
	{
		type: "function" as const,
		function: {
			name: "get_current_weather",
			description: "Get the current weather in a given location",
			parameters: {
				type: "object",
				properties: {
					location: {
						type: "string",
						description: "The city and state, e.g. San Francisco, CA",
					},
				},
				required: ["location"],
			},
		},
	},
];

const messages: OpenAI.ChatCompletionMessageParam[] = [
	{
		role: "system",
		content:
			"You are a helpful assistant that can get the current weather in a given location.",
	},
];

const getCurrentWeather = async (params: { location: string }) => {
	return `32 degrees  ${params.location}`;
};

const sendToLLM = async (content: string) => {
	messages.push({
		role: "user",
		content,
	});

	const completion = await client.chat.completions.create({
		model: "gpt-4.1-mini",
		messages,
		tools,
	});

	const message = completion?.choices[0]?.message;

	if (message) {
		messages.push(message);

		if (message.tool_calls) {
			for (const toolCall of message.tool_calls) {
				if (toolCall.type !== "function") {
					throw new Error("Tool call type must be function");
				}
				const result = await getCurrentWeather(
					JSON.parse(toolCall.function.arguments),
				);
				if (result) {
					messages.push({
						tool_call_id: toolCall.id,
						role: "tool",
						content: result,
					});
				}
			}
		}
		const completion = await client.chat.completions.create({
			model: "gpt-4.1-mini",
			messages,
		});
		const response = completion?.choices[0]?.message?.content;
		return response;
	}
};

const main = async () => {
	while (true) {
		const input: string = await new Promise((resolve) => {
			rl.question("Human: ", resolve);
		});

		if (input === "exit") {
			break;
		}
		const response = await sendToLLM(input);
		console.log("AI: ", response);
	}
};

main();
