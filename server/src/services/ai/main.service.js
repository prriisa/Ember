import { ChatGroq } from "@langchain/groq"
import { config } from "../../config/env.js"

const model = new ChatGroq({
  model: "openai/gpt-oss-120b",
  apiKey: config.groqApiKey,
  temperature: 0.4,
  maxTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 1200)
})

export default model