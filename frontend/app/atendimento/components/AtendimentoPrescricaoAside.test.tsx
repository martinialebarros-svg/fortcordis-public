import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AtendimentoPrescricaoAside from "./AtendimentoPrescricaoAside";

afterEach(() => {
  cleanup();
});

function Harness(props: { baixarPdfAtendimento?: (tipo: string) => void; hasPrescriptionItems?: boolean }) {
  return (
    <AtendimentoPrescricaoAside
      baixarPdfAtendimento={props.baixarPdfAtendimento ?? (() => {})}
      classificarAlertaPrescricao={() => "ok"}
      form={{ prescricao_retorno_dias: "", prescricao_orientacoes: "" }}
      gerandoPdfTipo={null}
      getAlertaPrescricaoClass={() => ""}
      hasPrescriptionItems={props.hasPrescriptionItems ?? true}
      imprimirPrescricao={() => {}}
      itensPrescricaoAtivos={[]}
      prescricaoErrosCount={0}
      prescricaoModoFoco={false}
      prescricaoSupport={{ alertasGerais: [] }}
      salvando={false}
      saveAtendimento={() => {}}
      setPrescricaoModoFoco={() => {}}
    />
  );
}

describe("AtendimentoPrescricaoAside", () => {
  it("oferece o receituario de controle especial na saida da prescricao", () => {
    const baixar = vi.fn();
    render(<Harness baixarPdfAtendimento={baixar} />);
    fireEvent.click(screen.getByRole("button", { name: /Receituário especial/i }));
    expect(baixar).toHaveBeenCalledWith("controle_especial");
    fireEvent.click(screen.getByRole("button", { name: /Baixar PDF/i }));
    expect(baixar).toHaveBeenCalledWith("prescricao");
  });
});
