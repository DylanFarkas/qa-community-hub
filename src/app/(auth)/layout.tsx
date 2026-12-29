import { Card, CardContent } from "@/components/ui/card";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-10">
      <div className="text-center">
        <p className="text-2xl font-semibold tracking-tight text-primary">
          Calidosos QA Hub
        </p>
        <p className="text-sm text-muted-foreground">
          Preguntar, compartir, responder y aprender.
        </p>
      </div>
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-5 py-2">{children}</CardContent>
      </Card>
    </main>
  );
}
