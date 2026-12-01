import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Project',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
