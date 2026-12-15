import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./style.css";
export const metadata = {
  title: "Synapse — Programming lab",
  description: "Solve a problem, test your code and defend your reasoning.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
import "./landing.css";
import "./lab.css";
