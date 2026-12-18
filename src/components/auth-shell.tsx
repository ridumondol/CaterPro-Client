import Image from "next/image";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="container-shell grid min-h-[calc(100vh-13rem)] items-stretch gap-0 py-12 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden rounded-l-3xl bg-ink-950 lg:block">
        <Image src="/images/hero-catering.jpg" alt="Catering setup for a celebration" fill priority sizes="50vw" className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <Brand inverse />
          <p className="mt-8 max-w-md text-3xl font-semibold leading-tight text-white">Every great event deserves food that brings people together.</p>
          <p className="mt-4 max-w-md text-sm leading-7 text-ink-200">Plan with clarity, book with confidence, and let catering teams do what they do best.</p>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-3xl border border-ink-100 bg-white px-6 py-10 shadow-sm lg:rounded-r-3xl lg:px-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden"><Brand className="mb-8" /></div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink-950">{title}</h1>
          <p className="mt-2 text-sm leading-7 text-ink-600">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
