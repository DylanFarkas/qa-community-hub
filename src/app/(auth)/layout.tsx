import { AccessMosaic } from "@/features/auth/components/access-mosaic";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh content-start bg-card dark:bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:content-stretch">
      <main className="flex items-center justify-center px-5 py-7 sm:px-10 lg:py-12">
        <div className="grid w-full max-w-109 gap-6 lg:gap-8">
          <p className="text-[15px]/5 font-semibold">Calidosos QA Hub</p>
          {children}
        </div>
      </main>
      <AccessMosaic />
    </div>
  );
}
