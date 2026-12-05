import "./globals.css";

export const metadata = {
  title: "Exam Prep AI",
  description: "Practice quizzes with scoring, review and rule-based hints.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <a className="brand" href="/">
            <span className="brand-mark">EP</span>
            <span>Exam Prep</span>
          </a>
          <nav className="nav">
            <a href="/practice">Practice</a>
            <a href="/bank">Question bank</a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>Project #82 - Manzi&apos;s 100 GitHub Projects Roadmap</p>
          <p>Deterministic hints and scoring. Optional AI is opt-in.</p>
        </footer>
      </body>
    </html>
  );
}