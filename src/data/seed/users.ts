import { sid } from "./ids";

export const ADMIN_ID = sid("user:admin");
export const TEACHER_ID = sid("user:teacher");
export const TEACHER2_ID = sid("user:teacher2");
export const GROUP_A = sid("group:a");
export const GROUP_B = sid("group:b");

export const groups = [
  { id: GROUP_A, name: "БББП-21-1", year: 3, teacher_id: TEACHER_ID },
  { id: GROUP_B, name: "БББП-22-2", year: 2, teacher_id: TEACHER2_ID },
];

export interface SeedUser {
  id: string;
  full_name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  group_id: string | null;
  avatar_color: string;
  bio: string | null;
}

export const users: SeedUser[] = [
  { id: ADMIN_ID, full_name: "Ерлан Сапаров", email: "admin@teacherlab.kz", role: "admin", group_id: null, avatar_color: "#203D32", bio: "Платформа әкімшісі." },
  { id: TEACHER_ID, full_name: "Гүлнар Әбенова", email: "teacher@teacherlab.kz", role: "teacher", group_id: null, avatar_color: "#B69A63", bio: "Педагогика ғылымдарының кандидаты, бастауыш білім беру кафедрасының доценті." },
  { id: TEACHER2_ID, full_name: "Марат Жақсылықов", email: "teacher2@teacherlab.kz", role: "teacher", group_id: null, avatar_color: "#5E7B68", bio: "Оқыту әдістемесі пәнінің оқытушысы." },
  { id: sid("user:s1"), full_name: "Аружан Серікқызы", email: "student@teacherlab.kz", role: "student", group_id: GROUP_A, avatar_color: "#5E7B68", bio: "3-курс студенті. Бастауыш сынып мұғалімі болуды армандаймын." },
  { id: sid("user:s2"), full_name: "Дәулет Нұрланұлы", email: "daulet@teacherlab.kz", role: "student", group_id: GROUP_A, avatar_color: "#76613A", bio: null },
  { id: sid("user:s3"), full_name: "Айгерім Қасымова", email: "aigerim@teacherlab.kz", role: "student", group_id: GROUP_A, avatar_color: "#2A4C3F", bio: null },
  { id: sid("user:s4"), full_name: "Нұрсұлтан Берікұлы", email: "nursultan@teacherlab.kz", role: "student", group_id: GROUP_A, avatar_color: "#B69A63", bio: null },
  { id: sid("user:s5"), full_name: "Мадина Төлегенова", email: "madina@teacherlab.kz", role: "student", group_id: GROUP_B, avatar_color: "#4C6655", bio: null },
  { id: sid("user:s6"), full_name: "Әлихан Омаров", email: "alikhan@teacherlab.kz", role: "student", group_id: GROUP_B, avatar_color: "#203D32", bio: null },
];

export const STUDENT_IDS = users.filter((u) => u.role === "student").map((u) => u.id);
