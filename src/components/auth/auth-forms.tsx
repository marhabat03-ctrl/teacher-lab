"use client";

import { useActionState, useState } from "react";
import { GraduationCap, Presentation } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { loginAction, registerAction, type FormState } from "@/lib/auth/actions";
import { Field, Input, Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";

export function LoginForm({ next, demoAccounts }: { next?: string; demoAccounts?: { email: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.kz" />
      </Field>
      <Field label="Құпиясөз" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Кіру...">Кіру</SubmitButton>
      <p className="text-center text-sm text-ink-muted">
        Аккаунтыңыз жоқ па? <Link href="/register" className="font-semibold text-brand hover:underline">Тіркелу</Link>
      </p>
      {demoAccounts && demoAccounts.length > 0 && (
        <div className="rounded-xl border border-gold/30 bg-gold-50 p-4 text-[13px]">
          <p className="mb-2 font-semibold text-gold-700">Демо аккаунттар (құпиясөз: TeacherLab2026)</p>
          <ul className="space-y-1 text-ink">
            {demoAccounts.map((a) => (
              <li key={a.email}><span className="font-mono text-[12.5px]">{a.email}</span> — {a.label}</li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

export function RegisterForm({ groups }: { groups: { id: string; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(registerAction, {});
  const [role, setRole] = useState<"student" | "teacher">("student");
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.success && <Notice tone="success">{state.success}</Notice>}
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-ink">Мен —</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {([["student", "Білім алушы", GraduationCap], ["teacher", "Оқытушы", Presentation]] as const).map(([value, label, Icon]) => (
            <label key={value} className={cn("flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-[14px] font-semibold transition", role === value ? "border-forest bg-forest text-onpri shadow-sm" : "border-line-strong bg-card text-ink-muted hover:border-gold-200 hover:text-ink")}>
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <Icon className="h-[18px] w-[18px]" /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Аты-жөні" htmlFor="fullName">
        <Input id="fullName" name="fullName" defaultValue={v.fullName} autoComplete="name" required placeholder={role === "teacher" ? "Мысалы: Гүлнар Ахметқызы" : "Мысалы: Аружан Серікқызы"} />
      </Field>
      <Field label="Email" htmlFor="email" hint={role === "teacher" ? "Оқытушы аккаунты осы почта арқылы бірден ашылады." : undefined}>
        <Input id="email" name="email" type="email" defaultValue={v.email} autoComplete="email" required />
      </Field>
      {role === "student" && (
        <Field label="Оқу тобы" htmlFor="groupId" hint={groups.length ? "Тобыңызды және оқытушыңызды таңдаңыз." : "Топтар әлі құрылмаған — кейін оқытушы сізді тобына қосады."}>
          <Select id="groupId" name="groupId" key={v.groupId ?? ""} defaultValue={v.groupId ?? ""} required={groups.length > 0}>
            <option value="">— Топты таңдаңыз —</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </Field>
      )}
      {role === "teacher" && (
        <p className="rounded-xl border border-gold-200 bg-gold-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-muted">
          Тіркелгеннен кейін <b className="text-ink">Оқытушы кабинетінде</b> өз тобыңызды құрып, пәндеріңіз бен лекцияларыңызды қосасыз. Олар тек сіздің топтарыңыздағы студенттерге көрінеді.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Құпиясөз" htmlFor="password" hint="Кемінде 8 таңба және бір сан.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Құпиясөзді қайталаңыз" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </Field>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Тіркелуде...">{role === "teacher" ? "Оқытушы ретінде тіркелу" : "Тіркелу"}</SubmitButton>
      <p className="text-center text-sm text-ink-muted">
        Аккаунтыңыз бар ма? <Link href="/login" className="font-semibold text-brand hover:underline">Кіру</Link>
      </p>
    </form>
  );
}
