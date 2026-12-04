import { useEffect, useMemo, useState } from "react"
import {NavLink, Outlet, useMatch, useNavigate, useSearchParams} from "react-router"
import { ArrowLeft, Plus, Search, Users, X } from "lucide-react"
import { getConversations, postCreateConversationDirect, postCreateConversationGroup } from "../services/conversations"
import { getUsers } from "../services/users"
import { useAuth } from "../auth/useAuth"

type Participant = {
	id: string
	email: string
	username: string
	createdAt: string
	updatedAt: string
}

type Message = {
	id: string
	content: string
	createdAt: string
	updatedAt: string
	userId: string
	conversationId: string
}

type Conversation = {
	id: string
	name: string | null
	isGroup: boolean
	createdAt: string
	updatedAt: string
	participants: Participant[]
	messages: Message[]
}

type NewConversationMode = "list" | "choose" | "direct" | "group"

export default function MessagesLayout() {
	const { user } = useAuth()
	const navigate = useNavigate()
	const [searchParams, setSearchParams] = useSearchParams()

	const isConversationOpen = Boolean(
		useMatch("/messages/:conversationId")
	)

	const [conversations, setConversations] = useState<Conversation[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState("")
	const [mode, setMode] = useState<NewConversationMode>("list")
	const [search, setSearch] = useState("")
	const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
	const [currentUsers, setCurrentUsers] = useState<Participant[]>([])
	const [groupName, setGroupName] = useState("")

	useEffect(() => {
		if (searchParams.get("new") === "1") {
			setMode("choose")
		}
	}, [searchParams])

	useEffect(() => {
		let cancelled = false

		getConversations()
			.then((data) => {
				if (!cancelled) {
					setConversations(data)
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(
						err instanceof Error
							? err.message
							: "Issue loading conversations"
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
	}, [])

	useEffect(() => {
		let cancelled = false

		async function loadUsers() {
			try {
				const users = await getUsers()

				if (!cancelled) {
					setCurrentUsers(users)
				}
			} catch (err: unknown) {
				if (!cancelled) {
					setError(
						err instanceof Error
							? err.message
							: "Issue fetching users"
					)
				}
			}
		}

		loadUsers()

		return () => {
			cancelled = true
		}
	}, [])

	const filteredUsers = useMemo(() => {
		const query = search.trim().toLowerCase()

		return currentUsers.filter((person) => {
			if (person.id === user?.id) {
				return false
			}

			return !query || person.username.toLowerCase().includes(query)
		})
	}, [currentUsers, search, user?.id])

	const selectedUsers = currentUsers.filter((person) =>
		selectedUserIds.includes(person.id)
	)

	async function handleCreateConversation() {
		setError("")

		if (mode !== "direct" && mode !== "group") {
			return
		}

		if (mode === "direct" && selectedUserIds.length !== 1) {
			setError("Direct messages require one person.")
			return
		}

		const trimmedGroupName = groupName.trim()

		if (mode === "group" && selectedUserIds.length === 0) {
			setError("Select at least one person for the group.")
			return
		}

		if (mode === "group" && !trimmedGroupName) {
			setError("Enter a group name.")
			return
		}

		try {
			const conversation =
				mode === "direct"
					? await postCreateConversationDirect({
							participantsIds: selectedUserIds,
							mode: "direct"
						})
					: await postCreateConversationGroup({
							participantsIds: selectedUserIds,
							name: trimmedGroupName,
							mode: "group"
						})

			setConversations((current) =>
				current.some((item) => item.id === conversation.id)
					? current
					: [conversation, ...current]
			)

			returnToConversationList()
			navigate(`/messages/${conversation.id}`)
		} catch (err: unknown) {
			setError(
				err instanceof Error
					? err.message
					: "Issue creating conversation"
			)
		}
	}

	function openNewConversation() {
		setSearch("")
		setSelectedUserIds([])
		setGroupName("")
		setMode("choose")
	}

	function returnToConversationList() {
		setSearch("")
		setGroupName("")
		setSelectedUserIds([])
		setMode("list")
		setSearchParams({})
	}

	function toggleUser(userId: string) {
		setSelectedUserIds((current) => {
			if (mode === "direct") {
				return current.includes(userId) ? [] : [userId]
			}

			return current.includes(userId)
				? current.filter((id) => id !== userId)
				: [...current, userId]
		})
	}

	return (
		<div className="grid h-full min-h-0 grid-cols-1 bg-slate-900 text-slate-100 md:grid-cols-[280px_minmax(0,1fr)]">
			<aside
				className={`min-h-0 flex-col border-r border-slate-700 ${
					isConversationOpen ? "hidden md:flex" : "flex"
				}`}
			>
				{mode === "list" ? (
					<>
						<header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-700 bg-slate-900 p-4">
							<h1 className="font-semibold">Conversations</h1>

							<button
								type="button"
								onClick={openNewConversation}
								aria-label="Start a new conversation"
								className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white"
							>
								<Plus size={20} aria-hidden="true" />
							</button>
						</header>

						{loading && (
							<p className="px-4 py-2 text-sm text-slate-400">
								Loading...
							</p>
						)}

						{error && (
							<p role="alert" className="px-4 py-2 text-sm text-red-400">
								{error}
							</p>
						)}

						<nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
							{conversations.map((conversation) => {
								const otherParticipant = (
									conversation.participants ?? []
								).find((participant) => participant.id !== user?.id)

								const title = conversation.isGroup
									? conversation.name ?? "Unnamed group"
									: otherParticipant?.username ?? "Unknown user"

								return (
									<NavLink
										key={conversation.id}
										to={`/messages/${conversation.id}`}
										className={({ isActive }) =>
											`block min-h-[44px] rounded-lg p-3 hover:bg-slate-700 ${
												isActive ? "bg-slate-800" : ""
											}`
										}
									>
										{title}
									</NavLink>
								)
							})}
						</nav>
					</>
				) : (
					<>
						<header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-700 bg-slate-900 p-4">
							<button
								type="button"
								onClick={returnToConversationList}
								aria-label="Back to conversations"
								className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white"
							>
								<ArrowLeft size={20} aria-hidden="true" />
							</button>

							<div>
								<h1 className="font-semibold">New conversation</h1>
								<p className="text-sm text-slate-400">
									Choose who to message
								</p>
							</div>
						</header>

						{mode === "choose" ? (
							<div className="space-y-2 p-3">
								<button
									type="button"
									onClick={() => setMode("direct")}
									className="flex min-h-[60px] w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-slate-800"
								>
									<Search size={20} aria-hidden="true" />

									<span>
										<span className="block font-medium">
											Direct message
										</span>
										<span className="text-sm text-slate-400">
											Find one person to message
										</span>
									</span>
								</button>

								<button
									type="button"
									onClick={() => setMode("group")}
									className="flex min-h-[60px] w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-slate-800"
								>
									<Users size={20} aria-hidden="true" />

									<span>
										<span className="block font-medium">New group</span>
										<span className="text-sm text-slate-400">
											Choose multiple people
										</span>
									</span>
								</button>
							</div>
						) : (
							<>
								<div className="space-y-3 p-3">
									<div className="relative">
										<Search
											size={18}
											aria-hidden="true"
											className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
										/>

										<input
											type="search"
											value={search}
											onChange={(event) => setSearch(event.target.value)}
											placeholder="Search by username"
											aria-label="Search users"
											className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-3 text-sm outline-none placeholder:text-slate-500 focus:border-blue-500"
										/>
									</div>

									{mode === "group" && selectedUsers.length > 0 && (
										<div className="space-y-3">
											<div className="flex flex-wrap gap-2">
												{selectedUsers.map((person) => (
													<button
														key={person.id}
														type="button"
														onClick={() => toggleUser(person.id)}
														className="flex min-h-[44px] items-center gap-1 rounded-full bg-blue-600/20 px-3 py-1 text-sm text-blue-200"
													>
														{person.username}
														<X size={14} aria-hidden="true" />
													</button>
												))}
											</div>

											<input
												type="text"
												value={groupName}
												onChange={(event) => setGroupName(event.target.value)}
												placeholder="Group name"
												aria-label="Group name"
												maxLength={80}
												className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-blue-500"
											/>
										</div>
									)}
								</div>

								<div className="min-h-0 flex-1 overflow-y-auto px-2">
									{filteredUsers.length === 0 ? (
										<p className="px-3 py-6 text-center text-sm text-slate-400">
											No users found.
										</p>
									) : (
										filteredUsers.map((person) => {
											const selected = selectedUserIds.includes(person.id)

											return (
												<button
													key={person.id}
													type="button"
													onClick={() => toggleUser(person.id)}
													aria-pressed={selected}
													className={`mb-1 flex min-h-[56px] w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-slate-800 ${
														selected
															? "bg-slate-800 ring-1 ring-blue-500"
															: ""
													}`}
												>
													<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-700 font-medium">
														{person.username.charAt(0).toUpperCase()}
													</span>

													<span className="min-w-0 flex-1 truncate font-medium">
														{person.username}
													</span>

													{selected && (
														<span className="text-sm text-blue-300">
															Selected
														</span>
													)}
												</button>
											)
										})
									)}
								</div>

								<footer className="border-t border-slate-700 p-3">
									<button
										type="button"
										disabled={selectedUserIds.length === 0}
										onClick={handleCreateConversation}
										className="min-h-[44px] w-full rounded-lg bg-blue-600 px-4 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
									>
										{mode === "direct"
											? "Start direct message"
											: `Create group (${selectedUserIds.length})`}
									</button>
								</footer>
							</>
						)}
					</>
				)}
			</aside>
			<section
				className={`min-h-0 min-w-0 ${
					isConversationOpen ? "flex flex-col" : "hidden md:block"
				}`}
			>
				{isConversationOpen && (
					<div className="shrink-0 border-b border-slate-700 p-2 md:hidden">
						<button
							type="button"
							onClick={() => navigate("/messages")}
							className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
						>
							<ArrowLeft size={18} aria-hidden="true" />
							Conversations
						</button>
					</div>
				)}

				<div className="min-h-0 flex-1">
					<Outlet />
				</div>
			</section>
		</div>
	)
}
