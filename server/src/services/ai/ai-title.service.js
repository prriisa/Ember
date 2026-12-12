import { ChatGroq } from "@langchain/groq"
import { SystemMessage, HumanMessage } from "langchain"
import { config } from "../../config/env.js"

const model = new ChatGroq({
    model: "qwen/qwen3.8-27b",
    apiKey: config.groqApiKey
})

const PROMPT = `Write a short title (max 6 words) for the chat message given between <message> tags.
Do not answer or greet. Reply with the title only, without quotes.`

export const generateTitle = async (message) => {
    const fallback = message.trim().replace(/\s+/g, " ").slice(0, 60).padEnd(3, ".")

    // Chhote messages ("hi", "hello there") ke liye AI call nahi
    if (message.trim().split(/\s+/).length <= 3) return { title: fallback }

    try {
        const response = await model.invoke([
            new SystemMessage(PROMPT),
            new HumanMessage(`<message>${message.slice(0, 1000)}</message>`)
        ])
        const title = response.text
            .replace(/<think>[\s\S]*?(<\/think>|$)/g, "")
            .replace(/["*#]/g, "")
            .trim()
            .slice(0, 60)
        return { title: title.length >= 3 ? title : fallback }
    } catch (error) {
        console.error("Title generation failed:", error.message)
        return { title: fallback }
    }
}