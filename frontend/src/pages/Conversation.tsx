import { useEffect, useState, type FormEvent } from "react"
import { useParams } from "react-router"
import { useAuth } from "../auth/useAuth"
import { getConversation } from "../services/conversations"
import { apiConnect } from "../api/client"

type Participant = {
	id: string
	username: string
}

type Message = {
	id: string
	content: string
	userId: string
	conversationId: string
	createdAt: string
	updatedAt: string
}

type ConversationData = {
	id: string
	name: string | null
	isGroup: boolean
	createdAt: string
	updatedAt: string
	participants: Participant[]
	messages: Message[]
}

export default function Conversation() {
	const { user } = useAuth()
	const { conversationId } = useParams()

	const [conversation, setConversation] = useState<ConversationData | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState("")
	const [message, setMessage] = useState("")

	useEffect(() => {
		if (!conversationId) {
			setLoading(false)
			setError("Conversation not found.")
			return
		}

		let cancelled = false

		setLoading(true)
		setError("")

		getConversation(conversationId)
			.then((data) => {
				if (!cancelled) {
					setConversation(data)
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(
						err instanceof Error
							? err.message
							: "Issue loading conversation"
					)
				}
			})
			.finally(() => {
				if (!cancelled) {
					setLoading(false)
				}
			})

		return () => {
			cancelled = true
		}
	}, [conversationId])

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		const trimmedMessage = message.trim()

		if (!trimmedMessage || !conversationId) {
			return
		}

		setError("")

		try {
			const createdMessage = await apiConnect(
				`/api/conversations/${conversationId}/messages`,
				{
					method: "POST",
					body: JSON.stringify({ data: trimmedMessage })
				}
			)

			setConversation((current) => {
				if (!current) {
					return current
				}

				return {
					...current,
					messages: [...current.messages, createdMessage]
				}
			})

			setMessage("")
		} catch (err: unknown) {
			setError(
				err instanceof Error ? err.message : "Could not send message"
			)
		}
	}

	const otherParticipant = conversation?.participants.find(
		(participant) => participant.id !== user?.id
	)

	const title = conversation
		? conversation.isGroup
			? conversation.name ?? "Group conversation"
			: otherParticipant?.username ?? "Conversation"
		: "Conversation"

	return (
		<div className="flex h-full min-h-0 flex-col bg-slate-950 text-slate-100">
			<header className="shrink-0 border-b border-slate-800 bg-slate-900 px-4 py-3">
				<div className="font-medium">{title}</div>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto p-4">
				<div className="flex flex-col gap-3">
					{loading && <p>Loading…</p>}

					{error && (
						<p role="alert" className="text-sm text-red-400">
							{error}
						</p>
					)}

					{conversation?.messages.map((currentMessage) => {
						const isMine = currentMessage.userId === user?.id
						const sender = conversation.participants.find(
							(participant) => participant.id === currentMessage.userId
						)

						return (
							<div
								key={currentMessage.id}
								className={`flex flex-col gap-1 ${
									isMine ? "items-end" : "items-start"
								}`}
							>
								{conversation.isGroup && !isMine && (
									<span className="px-2 text-xs text-slate-400">
										{sender?.username ?? "Unknown"}
									</span>
								)}

								<div
									className={`w-fit max-w-[80%] break-words rounded-2xl px-4 py-2 ${
										isMine
											? "bg-teal-600 text-white"
											: "bg-slate-800 text-slate-100"
									}`}
								>
									{currentMessage.content}
								</div>
							</div>
						)
					})}
				</div>
			</div>

			<footer className="shrink-0 border-t border-slate-800 bg-slate-900 p-3">
				<form onSubmit={handleSubmit} className="flex items-center gap-2">
					<input
						type="text"
						aria-label="Write a message"
						className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
						placeholder="Message…"
						value={message}
						onChange={(event) => setMessage(event.target.value)}
					/>

					<button
						type="submit"
						disabled={!message.trim()}
						className="min-h-[44px] shrink-0 rounded-xl bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Send
					</button>
				</form>
			</footer>
		</div>
	)
}
