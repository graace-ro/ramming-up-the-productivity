import {z} from "zod";
export const THEMES = ["classic", "dark", "ocean", "forest", "sunset"] as const;
export const ALARM_SOUNDS = ["bell", "chime", "digital", "birds", "gong"] as const;

export const Theme = z.enum(THEMES);
export type Theme = z.infer<typeof Theme>;

export const AlarmSound = z.enum(ALARM_SOUNDS);
export type AlarmSound = z.infer<typeof AlarmSound>; 
const Username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9_]+$/, "Letters, numbers, and underscores only");

const CreateProfileInput = z.object({ username: z.string().min(3).max(30) });

const UpdateProfileInput = z.object({
  username: Username.optional(),
  theme: Theme.optional(),
  alarmSound: AlarmSound.optional(),
})
.refine(
    (v) => Object.values(v).some((x) => x !== undefined),
    "No fields to update",
  );

const SearchUsersInput = z.object({ username: z.string().trim().toLowerCase().min(1) });

const CreateTaskInput = z.object({
  title: z.string().trim().min(1).max(200),                 
  description: z.string().max(2000).optional(),
});

const UpdateTaskInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  completed: z.boolean().optional(),
})
.refine(
    ({ id, ...rest }) => Object.values(rest).some((x) => x !== undefined),
    "No fields to update",
  );

const IdInput = z.object({ id: z.string().uuid() });

const CreateSessionInput = z.object({
  type: z.enum(["work", "break"]),
  durationSecs: z.number().int().positive(),
});

const SendRequestInput = z.object({ username: z.string().trim().toLowerCase().min(1) });
const AcceptRequestInput = z.object({ requesterId: z.string().uuid() });
const RemoveFriendInput = z.object({ userId: z.string().uuid() });


