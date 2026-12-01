import { apiConnect } from "../api/client"

type Participant = {
	id: string
	email: string
	username: string
	createdAt: string
	updatedAt: string
}

export function getUsers(): Promise<Participant[]> {
    return apiConnect("/api/users") as Promise<Participant[]>
}

