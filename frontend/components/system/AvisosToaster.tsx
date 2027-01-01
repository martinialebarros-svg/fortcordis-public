"use client";

import { Toaster } from "sonner";

// No topo e ao centro: o Fortinho ocupa o canto inferior direito e o sino de
// alertas, o superior direito. "expand" mostra os avisos um abaixo do outro; sem
// ele, o sucesso do salvamento cobriria o alerta disparado junto.
export default function AvisosToaster() {
  return (
    <Toaster
      position="top-center"
      theme="light"
      richColors
      closeButton
      expand
      containerAriaLabel="Avisos"
      toastOptions={{
        closeButtonAriaLabel: "Fechar aviso",
        style: { fontFamily: "inherit" },
      }}
    />
  );
}
