import type { Metadata } from "next";
import { EB_Garamond, Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/* Serifa dos títulos: a de livro de história, com algarismos antigos no ano. */
const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://globe-project-roan.vercel.app"),
  title: {
    default: "Atlas — fronteiras de qualquer data entre 123.000 a.C. e hoje",
    template: "%s — Atlas",
  },
  description:
    "Atlas histórico e geopolítico navegável, feito para estudar: um mapa " +
    "que mostra as fronteiras de qualquer data entre 123.000 a.C. e hoje, e " +
    "dossiês por país × período com fonte obrigatória. Open source (MIT + CC BY-SA 4.0).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${garamond.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* `atlas-tema` no body: o remapeamento do tema claro vale em toda página. */}
      <body className="atlas-tema min-h-full flex flex-col">
        {children}
        {/*
          O tema antes da primeira pintura (`beforeInteractive` vai para o
          <head>). Sem isto quem escolheu Dia via a página escura por um
          instante, até o React hidratar. Mesma regra de `useTema`: a escolha
          guardada, senão a do sistema.
        */}
        <Script id="tema" strategy="beforeInteractive">
          {"try{var t=localStorage.getItem('atlas-tema');if(t!=='claro'&&t!=='escuro')t=matchMedia('(prefers-color-scheme: light)').matches?'claro':'escuro';document.documentElement.dataset.tema=t}catch(e){}"}
        </Script>
      </body>
    </html>
  );
}
