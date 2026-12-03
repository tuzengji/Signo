import { z } from 'zod'

export const AddFriendInput = z.object({
  code: z.string().trim().toUpperCase().min(1).max(12),
})

export type AddFriendInput = z.infer<typeof AddFriendInput>

export const SendMessageInput = z.object({
  kind: z.enum(['text', 'cheer', 'room']).default('text'),
  body: z.string().max(1000).default(''),
})

export const RemoveFriendInput = z.object({
  code: z.string().trim().toUpperCase().min(1).max(12),
})
