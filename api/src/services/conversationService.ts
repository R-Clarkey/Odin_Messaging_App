import { connect } from "node:http2";
import { prisma } from "../db/prisma.ts";

export async function getConversations(userId: string) {
    const conversations: object = await prisma.conversation.findMany({
        where: {
            participants: {
                some: {
                    id: userId
                }
            }
        },
        include: {
            participants: true,
            messages: {
                orderBy: { createdAt: "desc"},
                take: 1
            }
        },
        orderBy: { updatedAt: "desc"}
    })
    return conversations
}

export async function getConversation(conversationId: string) {
    const conversation = await prisma.conversation.findUnique({
        where: {
            id: conversationId
        },
        include: {
            participants: true,
            messages: true
        }
    })
    return conversation
}

export async function createConversationDirect(userId: string, contactId: string) {
	if (userId === contactId) {
		throw new Error("You can't create a direct conversation with yourself")
	}

    console.log("Direct In Service", userId, contactId)

	const conversation = await prisma.conversation.create({
		data: {
			participants: {
				connect: [{ id: userId }, { id: contactId }],
			}
		},
        include: {
            participants: {
                select: {
                    id: true,
                    username: true
                }
            }
        }
	})

	return conversation
}


export async function createConversationGroup(userId: string, participantsIds: string[], groupName: string) {
    console.log("Conversation Group")
    console.log(userId, participantsIds, groupName)

    const allParticipantIds = [...new Set([userId, ...participantsIds])]

	const conversation = await prisma.conversation.create({
		data: {
			name: groupName.trim(),
			isGroup: true,
			participants: {
				connect: allParticipantIds.map((id) => ({ id }))
			}
		},
		include: {
			participants: {
				select: {
					id: true,
					username: true
				}
			},
			messages: true
		}
	})
    return conversation
}

export async function updateConversation(conversationId: string, name: string) {
    const conversation: object = await prisma.conversation.update({
        where: {
            id: conversationId
        },
        data: {
            name
        }
    })
    return conversation
}

export async function deleteConversation(conversationId: string) {
    const conversation: object = await prisma.conversation.delete({
        where: {
            id: conversationId
        }
    })
    return conversation
}

export async function getMembers(conversationId: string) {
    const members = await prisma.conversation.findUnique({
        where: {
            id: conversationId
        },
        include: {
            participants: true
        }
    })
    return members
}

export async function addMember(conversationId: string, userId: string) {
    const member = await prisma.conversation.update({
        where: {
            id: conversationId
        },
        data: {
            participants: {
                connect: {
                    id: userId
                }
            }
        }
    })
    return member
}

export async function removeMember(conversationId: string, userId: string) {
    const member = await prisma.conversation.update({
        where: {
            id: conversationId
        },
        data: {
            participants: {
                disconnect: {
                    id: userId
                }
            }
        }
    })
    return member
}

export async function createMessage(content: string, userId: string, conversationId: string) {
    const message = await prisma.message.create({
        data: {
            content, userId, conversationId
        },
        include: {
            user: true,
            conversation: true
        }
    })
    return message
}

export async function findDirectConversation(userId: string, contactId: string) {
	return prisma.conversation.findFirst({
		where: {
			AND: [
				{ participants: { some: { id: userId } } },
				{ participants: { some: { id: contactId } } },
				{ participants: { every: { id: { in: [userId, contactId] } } } },
			],
		},
		include: {
			participants: {
				select: { id: true, username: true },
			},
		},
	})
}