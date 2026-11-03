import LoginForm from "./LoginForm";
export const metadata = { title: "Entrar", robots: { index: false, follow: false } };
export default function Login() {
  return (
    <main><div className="inner" style={{ maxWidth: 420 }}>
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Admin</h1>
      <LoginForm />
    </div></main>
  );
}
