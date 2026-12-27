"use client";

// Endereço do novo tutor na janela de novo agendamento: consulta do CEP e
// georreferenciamento. Antes ficava dentro de NovoAgendamentoModal.tsx; o
// texto de cada parte é o mesmo.

import { useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import api from "@/lib/axios";
import { formatarCepVisual, normalizarCep } from "@/lib/atendimento-cadastro";
import { normalizarCoordenadaOpcional } from "@/lib/coordinates";
import type { NovoTutorForm } from "./tipos";

export function useEnderecoTutor(
  novoTutor: NovoTutorForm,
  setNovoTutor: Dispatch<SetStateAction<NovoTutorForm>>,
) {
  const [consultandoCepTutor, setConsultandoCepTutor] = useState(false);
  const [geocodificandoTutor, setGeocodificandoTutor] = useState(false);
  const [statusEnderecoTutor, setStatusEnderecoTutor] = useState("");
  const ultimoCepConsultadoTutorRef = useRef("");
  const consultaCepTutorSequenciaRef = useRef(0);

  const consultarCepTutor = async (cepFonte = novoTutor.cep) => {
    const cep = normalizarCep(cepFonte || "");
    if (cep.length !== 8) return;
    if (ultimoCepConsultadoTutorRef.current === cep) return;

    const sequencia = consultaCepTutorSequenciaRef.current + 1;
    consultaCepTutorSequenciaRef.current = sequencia;

    try {
      setConsultandoCepTutor(true);
      setStatusEnderecoTutor("Consultando CEP...");
      const response = await api.get(`/clinicas/cep/${cep}`);
      const item = response?.data?.item || {};

      if (sequencia !== consultaCepTutorSequenciaRef.current) {
        return;
      }

      setNovoTutor((prev) => ({
        ...prev,
        cep: formatarCepVisual(item.cep || cep),
        endereco: item.logradouro || prev.endereco,
        complemento: prev.complemento || item.complemento || "",
        bairro: item.bairro || prev.bairro,
        cidade: item.cidade || prev.cidade,
        estado: item.estado || prev.estado,
        latitude: null,
        longitude: null,
        place_id: "",
        endereco_normalizado: "",
      }));
      ultimoCepConsultadoTutorRef.current = normalizarCep(item.cep || cep);
      setStatusEnderecoTutor(
        item?.bairro_origem === "aprendizado"
          ? "CEP preenchido com bairro aprendido. Informe o numero e georreferencie o endereco."
          : "CEP preenchido pelo ViaCEP. Informe o numero e georreferencie o endereco."
      );
    } catch (error: any) {
      if (sequencia !== consultaCepTutorSequenciaRef.current) {
        return;
      }
      ultimoCepConsultadoTutorRef.current = "";
      const detail = error?.response?.data?.detail || error?.message || "Falha ao consultar CEP.";
      setStatusEnderecoTutor(String(detail));
    } finally {
      if (sequencia === consultaCepTutorSequenciaRef.current) {
        setConsultandoCepTutor(false);
      }
    }
  };

  const geocodificarTutorEndereco = async () => {
    if (!novoTutor.endereco.trim() || !novoTutor.numero.trim() || !novoTutor.cidade.trim() || !novoTutor.estado.trim()) {
      setStatusEnderecoTutor("Preencha endereco, numero, cidade e UF para georreferenciar o tutor.");
      return;
    }

    try {
      setGeocodificandoTutor(true);
      setStatusEnderecoTutor("");
      const response = await api.post("/agenda/geocode-endereco-tutor", {
        endereco: novoTutor.endereco,
        numero: novoTutor.numero,
        complemento: novoTutor.complemento,
        bairro: novoTutor.bairro,
        cidade: novoTutor.cidade,
        estado: novoTutor.estado,
        cep: novoTutor.cep,
      });
      const item = response?.data?.item || {};
      setNovoTutor((prev) => ({
        ...prev,
        bairro: item.bairro || prev.bairro,
        cidade: item.cidade || prev.cidade,
        estado: item.estado || prev.estado,
        cep: item.cep || prev.cep,
        latitude: normalizarCoordenadaOpcional(item.latitude) ?? prev.latitude,
        longitude: normalizarCoordenadaOpcional(item.longitude) ?? prev.longitude,
        place_id: item.place_id || prev.place_id,
        endereco_normalizado: item.endereco_normalizado || prev.endereco_normalizado,
      }));
      setStatusEnderecoTutor("Endereco do tutor georreferenciado com sucesso.");
    } catch (error: any) {
      const detail = error?.response?.data?.detail || error?.message || "Falha ao georreferenciar o tutor.";
      setStatusEnderecoTutor(String(detail));
    } finally {
      setGeocodificandoTutor(false);
    }
  };

  return {
    consultandoCepTutor,
    setConsultandoCepTutor,
    geocodificandoTutor,
    setGeocodificandoTutor,
    statusEnderecoTutor,
    setStatusEnderecoTutor,
    ultimoCepConsultadoTutorRef,
    consultaCepTutorSequenciaRef,
    consultarCepTutor,
    geocodificarTutorEndereco,
  };
}
