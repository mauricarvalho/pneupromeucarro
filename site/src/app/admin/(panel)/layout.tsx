import Link from "next/link";
import AdminNav from "./AdminNav";

export const metadata = { robots: { index: false, follow: false } };

/** Área restrita: barra lateral no desktop, abas no celular. A sessão já foi checada no middleware. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">Pneu pro Meu Carro <em>admin</em></Link>
        <AdminNav />
        <form action="/api/admin/logout" method="post"><button className="lnk" type="submit">sair</button></form>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
