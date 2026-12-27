"use client";

// Edição do WhatsApp do destinatário (clínica ou tutor) da mensagem da
// janela de novo agendamento. Antes ficava dentro de NovoAgendamentoModal.tsx;
// o texto de cada parte é o mesmo.

import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import api from "@/lib/axios";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import {
  formatarWhatsAppVisual,
  normalizarWhatsappsParaApi,
  prepararWhatsappsFormulario,
} from "@/lib/clinica-whatsapp";
import type {
  ClinicaOption,
  FormDataAgenda,
  TutorOption,
  TutorPanoramaData,
} from "./tipos";
import { extrairMensagemErro } from "./utilitarios";

interface EntradaEdicaoWhatsappDestinatario {
  formData: FormDataAgenda;
  clinicaSelecionada: ClinicaOption | null;
  telefoneTutorReservaManual: string;
  fortinho: ReturnType<typeof useFortinho>;
  setClinicas: Dispatch<SetStateAction<ClinicaOption[]>>;
  setTutores: Dispatch<SetStateAction<TutorOption[]>>;
  setTutorPanorama: Dispatch<SetStateAction<TutorPanoramaData | null>>;
}

export function useEdicaoWhatsappDestinatario({
  formData,
  clinicaSelecionada,
  telefoneTutorReservaManual,
  fortinho,
  setClinicas,
  setTutores,
  setTutorPanorama,
}: EntradaEdicaoWhatsappDestinatario) {
  const [editandoWhatsappDestinatario, setEditandoWhatsappDestinatario] = useState(false);
  const [whatsappsDestinatarioEdicao, setWhatsappsDestinatarioEdicao] = useState<string[]>([""]);
  const [salvandoWhatsappDestinatario, setSalvandoWhatsappDestinatario] = useState(false);

  const iniciarEdicaoWhatsappDestinatario = () => {
    if (formData.reserva_destinatario_manual === "clinica") {
      if (!clinicaSelecionada) return;
      setWhatsappsDestinatarioEdicao(
        prepararWhatsappsFormulario(
          clinicaSelecionada.whatsapps,
          clinicaSelecionada.telefone,
        ),
      );
    } else {
      if (!formData.tutor_id) return;
      setWhatsappsDestinatarioEdicao([
        telefoneTutorReservaManual
          ? formatarWhatsAppVisual(telefoneTutorReservaManual)
          : "",
      ]);
    }

    setEditandoWhatsappDestinatario(true);
  };

  const cancelarEdicaoWhatsappDestinatario = () => {
    setEditandoWhatsappDestinatario(false);
    setWhatsappsDestinatarioEdicao([""]);
  };

  const atualizarWhatsappDestinatarioEdicao = (indice: number, valor: string) => {
    setWhatsappsDestinatarioEdicao((atuais) =>
      atuais.map((item, itemIndice) =>
        itemIndice === indice ? formatarWhatsAppVisual(valor) : item,
      ),
    );
  };

  const adicionarWhatsappClinicaEdicao = () => {
    setWhatsappsDestinatarioEdicao((atuais) =>
      atuais.length >= 10 ? atuais : [...atuais, ""],
    );
  };

  const removerWhatsappClinicaEdicao = (indice: number) => {
    setWhatsappsDestinatarioEdicao((atuais) => {
      const restantes = atuais.filter((_, itemIndice) => itemIndice !== indice);
      return restantes.length > 0 ? restantes : [""];
    });
  };

  const salvarWhatsappDestinatario = async () => {
    const numerosNormalizados = normalizarWhatsappsParaApi(whatsappsDestinatarioEdicao);
    if (numerosNormalizados.length === 0) {
      fortinho.notify({
        title: "WhatsApp não informado",
        message: "Informe pelo menos um número de WhatsApp antes de salvar.",
        mood: "alert",
        gesture: "idle",
      });
      return;
    }

    setSalvandoWhatsappDestinatario(true);
    try {
      if (formData.reserva_destinatario_manual === "clinica") {
        const clinicaId = Number.parseInt(formData.clinica_id, 10);
        if (!Number.isFinite(clinicaId)) {
          throw new Error("Selecione uma clínica antes de editar o WhatsApp.");
        }

        const response = await api.put(`/clinicas/${clinicaId}/whatsapps`, {
          whatsapps: numerosNormalizados,
        });
        const clinicaAtualizada = response?.data as ClinicaOption;
        setClinicas((atuais) =>
          atuais.map((clinica) =>
            clinica.id === clinicaId
              ? { ...clinica, ...clinicaAtualizada }
              : clinica,
          ),
        );
      } else {
        const tutorId = Number.parseInt(formData.tutor_id, 10);
        if (!Number.isFinite(tutorId)) {
          throw new Error("Selecione um tutor antes de editar o WhatsApp.");
        }

        const whatsapp = numerosNormalizados[0];
        const response = await api.put(`/tutores/${tutorId}`, { whatsapp });
        const tutorAtualizado = response?.data as TutorOption;
        setTutores((atuais) =>
          atuais.map((tutor) =>
            tutor.id === tutorId
              ? { ...tutor, ...tutorAtualizado, whatsapp }
              : tutor,
          ),
        );
        setTutorPanorama((atual) =>
          atual && atual.tutor.id === tutorId
            ? { ...atual, tutor: { ...atual.tutor, whatsapp } }
            : atual,
        );
      }

      setEditandoWhatsappDestinatario(false);
      setWhatsappsDestinatarioEdicao([""]);
      fortinho.notify({
        title: "WhatsApp atualizado",
        message: "O contato foi salvo e já será usado nesta mensagem.",
        mood: "happy",
        gesture: "wave",
      });
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      fortinho.notify({
        title: "Erro ao salvar WhatsApp",
        message: extrairMensagemErro(detail),
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
    } finally {
      setSalvandoWhatsappDestinatario(false);
    }
  };

  return {
    editandoWhatsappDestinatario,
    setEditandoWhatsappDestinatario,
    whatsappsDestinatarioEdicao,
    setWhatsappsDestinatarioEdicao,
    salvandoWhatsappDestinatario,
    setSalvandoWhatsappDestinatario,
    iniciarEdicaoWhatsappDestinatario,
    cancelarEdicaoWhatsappDestinatario,
    atualizarWhatsappDestinatarioEdicao,
    adicionarWhatsappClinicaEdicao,
    removerWhatsappClinicaEdicao,
    salvarWhatsappDestinatario,
  };
}
