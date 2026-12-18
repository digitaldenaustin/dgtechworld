export const metadata = { title: "Account", robots: { index: false, follow: false } };
export default function AuthRoot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
