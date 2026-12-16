import type { ReactNode } from "react";
import { ShellApp } from "@/components/nav/ShellApp";
import { BotonSalir } from "@/components/salir/BotonSalir";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <ShellApp botonSalir={<BotonSalir />}>{children}</ShellApp>;
}
