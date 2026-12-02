import { type Request, type Response } from 'express';
import * as conversationService from "../services/conversationService.ts"
import { asyncHandler } from "../middleware/asyncHandler.ts"
import { prisma } from "../db/prisma.ts";

const getConversations = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversations = await conversationService.getConversations(req.user.id)
  res.status(200).json(conversations)
});

const createConversation = asyncHandler(async (req: Request, res: Response) => {
	if (!req.user?.id) {
		return res.status(401).json({ error: "Not authenticated" })
	}

	const { mode, participantsIds, name } = req.body

	if (mode !== "direct" && mode !== "group") {
		return res.status(400).json({ error: "Conversation mode incorrectly supplied" })
	}

	if (!Array.isArray(participantsIds) || !participantsIds.every((id) => typeof id === "string")) {
		return res.status(400).json({ error: "participantsIds must be an array of IDs" })
	}

	if (mode === "direct") {
		if (participantsIds.length !== 1) {
			return res.status(400).json({ error: "A direct conversation requires exactly one contact ID" })
		}

  const existingConversation = await conversationService.findDirectConversation(
    req.user.id,
    participantsIds[0]
  )

  if (existingConversation) {
    console.log("Found existing conversation", existingConversation.id)
    return res.status(200).json(existingConversation)
  }

		const conversation = await conversationService.createConversationDirect(
			req.user.id,
			participantsIds[0],
		)

		return res.status(201).json(conversation)
	}

  if (mode === "group") {
    console.log("Group reached")
    console.log(mode, participantsIds, name)
    const conversation = await conversationService.createConversationGroup(
      req.user.id,
      participantsIds,
      name
    )
    return res.status(201).json(conversation)
  }
})

const getConversation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const id = req.params.id as string
  const conversation = await conversationService.getConversation(id)
  res.status(200).json(conversation)
})

const updateConversation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversationId = req.params.id as string
  const { name } = req.body
  const conversation = await conversationService.updateConversation(conversationId, name)
  res.status(200).json(conversation)
})

const deleteConversation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversationId = req.params.id as string
  const conversation = await conversationService.deleteConversation(conversationId)
  res.status(200).json(conversation)
})

const getMembers = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversationId = req.params.id as string
  const members = await conversationService.getMembers(conversationId)
  res.status(200).json(members)
})

const addMember = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversationId = req.params.id as string
  const { userId } = req.body
  const member = await conversationService.addMember(conversationId, userId)
  res.status(200).json(member)
})

const removeMember = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const conversationId = req.params.id as string
  const userId = req.params.userId as string
  const member = await conversationService.removeMember(conversationId, userId)
  res.status(200).json(member)
})

const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Not authenticated" })
  }
  const { data } = req.body
  const userId = req.user.id
  const conversationId = req.params.id as string
  const message = await conversationService.createMessage(data, userId, conversationId)
  res.status(201).json(message)
})

export{
  getConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
  getMembers,
  addMember,
  removeMember,
  sendMessage
}
