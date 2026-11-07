import Link from "next/link";
import AdminNav from "./AdminNav";
import { JobsProvider } from "./Jobs";

export const metadata = { robots: { index: false, follow: false } };

/** Área restrita: barra lateral no desktop, abas no celular. A sessão já foi checada no middleware. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Marca este navegador como "do dono": o layout público lê a flag e desliga o GA4/Ads para ele.
  const noga = <script dangerouslySetInnerHTML={{ __html: "try{localStorage.setItem('pmc_noga','1');document.cookie='pmc_noga=1;path=/;max-age=31536000;SameSite=Lax'}catch(e){}" }} />;
  return (
    <JobsProvider><div className="adm">
      {noga}
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">Pneu pro Meu Carro <em>admin</em></Link>
        <AdminNav />
        <form action="/api/admin/logout" method="post"><button className="lnk" type="submit">sair</button></form>
      </aside>
      <main className="adm-main">{children}</main>
    </div></JobsProvider>
  );
}
