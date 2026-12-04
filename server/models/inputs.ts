import {z} from "zod";
export const THEMES = ["classic", "dark", "ocean", "forest", "sunset"] as const;
export const ALARM_SOUNDS = [
  "bell",
  "chime",
  "digital",
  "birds",
  "gong",
  "carolina",
] as const;

export const Theme = z.enum(THEMES);
export type Theme = z.infer<typeof Theme>;

export const AlarmSound = z.enum(ALARM_SOUNDS);
export type AlarmSound = z.infer<typeof AlarmSound>; 
export const Username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9_]+$/, "Letters, numbers, and underscores only");

export const CreateProfileInput = z.object({ username: Username });
export const UsernameAvailableInput = z.object({ username: Username });

export const UpdateProfileInput = z.object({
  username: Username.optional(),
  theme: Theme.optional(),
  alarmSound: AlarmSound.optional(),
})
.refine(
    (v) => Object.values(v).some((x) => x !== undefined),
    "No fields to update",
  );

export const SearchUsersInput = z.object({ username: z.string().trim().toLowerCase().min(1) });

export const CreateTaskInput = z.object({
  title: z.string().trim().min(1).max(200),                 
  description: z.string().max(2000).optional(),
});

export const UpdateTaskInput = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(2000).nullable().optional(),
  completed: z.boolean().optional(),
})
.refine(
    ({ id, ...rest }) => Object.values(rest).some((x) => x !== undefined),
    "No fields to update",
  );

export const IdInput = z.object({ id: z.string().uuid() });

export const CreateSessionInput = z.object({
  type: z.enum(["work", "break"]),
  durationSecs: z.number().int().positive().max(4 * 60 * 60),
});

export const SendRequestInput = z.object({ username: z.string().trim().toLowerCase().min(1) });
export const AcceptRequestInput = z.object({ requesterId: z.string().uuid() });
export const RemoveFriendInput = z.object({ userId: z.string().uuid() });


