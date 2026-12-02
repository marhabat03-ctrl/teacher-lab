"use client";

import { useActionState } from "react";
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
        Аккаунтыңыз жоқ па? <Link href="/register" className="font-semibold text-forest hover:underline">Тіркелу</Link>
      </p>
      {demoAccounts && demoAccounts.length > 0 && (
        <div className="rounded-xl border border-gold-200 bg-gold-50 p-4 text-[13px]">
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
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.success && <Notice tone="success">{state.success}</Notice>}
      <Field label="Аты-жөні" htmlFor="fullName">
        <Input id="fullName" name="fullName" autoComplete="name" required placeholder="Мысалы: Аружан Серікқызы" />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Оқу тобы" htmlFor="groupId" hint="Тобыңыз тізімде болмаса, кейін оқытушы қосады.">
        <Select id="groupId" name="groupId" defaultValue="">
          <option value="">— Топты таңдаңыз —</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Құпиясөз" htmlFor="password" hint="Кемінде 8 таңба және бір сан.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Құпиясөзді қайталаңыз" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </Field>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Тіркелуде...">Тіркелу</SubmitButton>
      <p className="text-center text-sm text-ink-muted">
        Аккаунтыңыз бар ма? <Link href="/login" className="font-semibold text-forest hover:underline">Кіру</Link>
      </p>
    </form>
  );
}
