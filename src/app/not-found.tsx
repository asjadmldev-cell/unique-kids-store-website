import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main id="main" className="mx-auto flex min-h-svh max-w-lg flex-col items-start justify-center gap-5 px-6">
    <p className="text-sm font-semibold text-primary">404</p>
    <h1 className="text-3xl font-bold">This page isn’t here.</h1>
    <p className="text-muted-foreground">Let’s take you back to Unique Kids Zone.</p>
    <Button asChild><Link href="/">Back to home</Link></Button>
  </main>;
}
