import type { Metadata } from "next"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

export const metadata: Metadata = {
  title: "ANiMA",
  description: "AI Chat Application",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ko"
      className={`dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full overflow-hidden">
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </body>
    </html>
  )
}
