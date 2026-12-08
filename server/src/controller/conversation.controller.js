
import { generateTitle } from "../services/ai/ai-title.service.js"
import AppError from "../utils/AppError.js"
import { sendSuccess } from "../utils/apiResponse.js"
import { createConversation, deleteConversationByIdAndUser, findConversationByIdAndUser, findConversationsByUser } from "../DAO/conversation.dao.js"
import model from "../services/ai/main.service.js"
import { createMessage, deleteMessagesByConversation, findMessagesByConversation } from "../DAO/message.dao.js"
import { AIMessage, HumanMessage, SystemMessage } from "langchain"

const PREVIEW_WORD_LIMIT = 100

const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length

const truncatePreviewText = (text) => {
    const wordPattern = /\S+/g
    let wordCount = 0
    let match

    while ((match = wordPattern.exec(text))) {
        wordCount += 1
        if (wordCount === PREVIEW_WORD_LIMIT) {
            return text.slice(0, match.index + match[0].length)
        }
    }

    return text
}

const getTextContent = (content) => {
    if (typeof content === "string") return content
    if (!Array.isArray(content)) return ""

    return content.map(part =>
        typeof part === "string" ? part : typeof part?.text === "string" ? part.text : ""
    ).join("")
}

const sendStreamError = (res, error) => {
    console.error("AI response stream failed:", error)
    if (res.destroyed || res.writableEnded) return

    res.write(`data: ${JSON.stringify({
        type: "error",
        message: "Ember couldn't complete the response. Please try again."
    })}\n\n`)
    res.end()
}

export const handleMessage = async (req, res, next) => {
    const { content, conversation: conversationId } = req.body
    const user = req.user

    let conversation = null

    if (!conversationId) {
        const { title } = await generateTitle(content)

        conversation = await createConversation({ user: user.id, title })
    }

    else {
        conversation = await findConversationByIdAndUser(conversationId, user.id)

        if (!conversation) {
            return next(new AppError(404, 'Conversation not found'))
        }
    }

    const messages = (await findMessagesByConversation(conversation._id)).map(message => {
        if (message.role === "user") {
            return new HumanMessage(message.content)
        }
        else if (message.role === "assistant") {
            return new AIMessage(message.content)
        }
        return null
    }).filter(Boolean)

    messages.push(new HumanMessage(content))

    await createMessage({
        role: "user",
        content: content,
        conversation: conversation._id
    })

    const stream = await model.stream([new SystemMessage(`
        your name is "EMBER" you are created by PRIYA SHARMA 
        `), ...messages])


    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    let aiMessage = null
    let responseText = ""

    try {
        res.write(`data: ${JSON.stringify({
            conversationId: conversation._id,
            title: conversation.title
        })}\n\n`)

        for await (const chunk of stream) {
            aiMessage = aiMessage ? aiMessage.concat(chunk) : chunk
            const chunkText = getTextContent(chunk.content)
            responseText += chunkText

            if (chunkText) {
                res.write(`data: ${JSON.stringify({ chunk: chunkText })}\n\n`)
            }
        }

        if (!responseText.trim()) {
            throw new Error("The model response did not contain text.")
        }

        await createMessage({
            role: "assistant",
            conversation: conversation._id,
            content: JSON.stringify(aiMessage.toDict())
        })

        res.end()
    } catch (error) {
        sendStreamError(res, error)
    }
}

export const handlePreviewMessage = async (req, res) => {
    const messages = [
        new SystemMessage("Answer the user clearly and completely in no more than 100 words."),
        ...req.body.messages.map(message =>
            message.role === "user"
                ? new HumanMessage(message.content)
                : new AIMessage(message.content)
        )
    ]
    const stream = await model.stream(messages)
    let generatedText = ""
    let sentText = ""

    res.setHeader("Content-Type", "text/event-stream")
    res.setHeader("Cache-Control", "no-cache")
    res.setHeader("Connection", "keep-alive")

    try {
        for await (const chunk of stream) {
            generatedText += getTextContent(chunk.content)
            const responseText = truncatePreviewText(generatedText)
            const newText = responseText.slice(sentText.length)

            if (newText) {
                res.write(`data: ${JSON.stringify({ chunk: newText })}\n\n`)
            }

            sentText = responseText
            if (countWords(generatedText) > PREVIEW_WORD_LIMIT) break
        }

        if (!generatedText.trim()) {
            throw new Error("The model response did not contain text.")
        }
    } catch (error) {
        sendStreamError(res, error)
        return
    }

    res.end()
}

export const getAllConversation = async (req, res) => {
    let user = req.user

    let conversation = await findConversationsByUser(user.id)

    return sendSuccess(res, 200, "Conversations fetched successfully", conversation)
}

export const getmessageByConversation = async (req, res, next) => {
    const { conversationId } = req.params
    const user = req.user

    const conversation = await findConversationByIdAndUser(conversationId, user.id)
    if (!conversation) {
        return next(new AppError(404, "conversation not found"))
    }

    const message = await findMessagesByConversation(conversationId)

    return sendSuccess(res, 200, "messages fetched successfully", message)
}

export const deleteConversation = async (req, res, next) => {
    const { conversationId } = req.params
    const user = req.user

    const conversation = await findConversationByIdAndUser(conversationId, user.id)

    if (!conversation) {
        return next(new AppError(404, "conversation not found"))
    }

    const messages = await findMessagesByConversation(conversationId)

    if(!messages){
        return next(new AppError(404, "messages not found"))
    }

    await deleteConversationByIdAndUser(conversationId, user.id)

    await deleteMessagesByConversation(conversationId)

    return sendSuccess(res, 200, "conversation deleted successfully")
}