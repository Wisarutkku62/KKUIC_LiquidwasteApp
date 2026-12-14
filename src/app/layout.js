import { Bai_Jamjuree, Sora } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/context/UserContext";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { DialogProvider } from "@/context/DialogContext";

const baiJamjuree = Bai_Jamjuree({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-en",
  display: "swap",
});

export const metadata = {
  title: "Zero Liquid Waste | แยกน้ำลดคาร์บอน",
  description: "ระบบจัดการขยะประเภทของเหลวก่อนทิ้งและสะสมแต้มรักษ์โลก",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="th"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${baiJamjuree.variable} ${sora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans">
        <ThemeProvider>
          <AuthProvider>
            <UserProvider>
              <DialogProvider>{children}</DialogProvider>
            </UserProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}