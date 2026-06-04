import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export function PageHeader({ title, back = "/home" }: { title: string; back?: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-border bg-card px-5 pt-12 pb-4">
      <Link to={back} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted">
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="flex-1 text-center text-base font-semibold">{title}</h1>
      <div className="w-9" />
    </header>
  );
}
