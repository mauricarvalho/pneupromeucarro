import Spinner from "@/components/Spinner";
/** Mostrado pelo App Router enquanto a página do admin consulta o banco/Google/APIs. */
export default function Loading() { return <Spinner page label="consultando os dados…" />; }
