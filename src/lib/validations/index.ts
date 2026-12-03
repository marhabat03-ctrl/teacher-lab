import { z } from "zod";

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Деректер қате толтырылған.";
}

const email = z.string().trim().min(3, "Email енгізіңіз.").max(200).email("Email форматы қате.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Құпиясөзді енгізіңіз.").max(200),
  next: z.string().optional(),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, "Аты-жөніңізді толық жазыңыз.").max(120, "Аты-жөні тым ұзын."),
    email,
    password: z
      .string()
      .min(8, "Құпиясөз кемінде 8 таңбадан тұруы керек.")
      .max(128)
      .regex(/[0-9]/, "Құпиясөзде кемінде бір сан болуы керек."),
    confirm: z.string(),
    groupId: z.string().uuid().or(z.literal("")).optional(),
    role: z.enum(["student", "teacher"], { message: "Рөлді таңдаңыз: Білім алушы немесе Оқытушы." }).default("student"),
  })
  .refine((d) => d.password === d.confirm, { message: "Құпиясөздер сәйкес келмейді.", path: ["confirm"] });

export const uuid = z.string().uuid("Идентификатор қате.");

export const chatMessageSchema = z.object({
  content: z.string().trim().min(1, "Хабарлама бос болмауы керек.").max(2000, "Хабарлама тым ұзын (2000 таңбадан аспауы керек)."),
});

export const assistantSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(30),
});

export const caseAnswerSchema = z.object({
  answer: z.string().trim().min(80, "Жауап кемінде 80 таңбадан тұруы керек.").max(6000, "Жауап тым ұзын."),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(3, "Аты-жөніңізді толық жазыңыз.").max(120),
  bio: z.string().trim().max(500, "Өзіңіз туралы мәтін 500 таңбадан аспауы керек.").optional().default(""),
});

export const classroomSetupSchema = z.object({
  scenarioId: uuid,
  topic: z.string().trim().min(3, "Сабақ тақырыбын жазыңыз.").max(200),
  objectives: z.array(z.string().trim().min(3).max(300)).min(1, "Кемінде бір оқу мақсатын жазыңыз.").max(5),
  methods: z.array(z.string().trim().min(2).max(100)).min(1, "Кемінде бір әдіс таңдаңыз.").max(8),
});

export const classroomTurnSchema = z.object({
  content: z.string().trim().min(3, "Нұсқаулық тым қысқа.").max(1500, "Нұсқаулық тым ұзын."),
});
