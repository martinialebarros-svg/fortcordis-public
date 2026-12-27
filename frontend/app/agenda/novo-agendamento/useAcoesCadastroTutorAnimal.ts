"use client";

// Ações do cadastro rápido de tutor e de animal da janela de novo
// agendamento: abrir cada janela de cadastro e salvar o tutor ou o animal.
// Antes ficavam dentro de NovoAgendamentoModal.tsx; o texto de cada função é
// o mesmo.

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import { patientAgePayload } from "@/lib/paciente-idade";
import { normalizarCoordenadaOpcional } from "@/lib/coordinates";
import { chaveOperacaoTutor, concluirOperacaoTutor } from "@/lib/tutor-mesclagem";
import type {
  ClinicaOption,
  FormDataAgenda,
  NovoAnimalForm,
  NovoTutorForm,
  PacienteOption,
  TutorOption,
  TutorPanoramaData,
} from "./tipos";
import {
  buildInitialAnimalForm,
  buildInitialTutorForm,
  extrairMensagemErro,
  resumoEnderecoTutor,
  tutorTemGeorreferenciamento,
} from "./utilitarios";

interface EntradaAcoesCadastroTutorAnimal {
  fortinho: ReturnType<typeof useFortinho>;
  setPacientes: Dispatch<SetStateAction<PacienteOption[]>>;
  tutores: TutorOption[];
  setTutores: Dispatch<SetStateAction<TutorOption[]>>;
  clinicas: ClinicaOption[];
  setTutorSelecionado: Dispatch<SetStateAction<string>>;
  tutorPanorama: TutorPanoramaData | null;
  setModalTutorAberto: Dispatch<SetStateAction<boolean>>;
  setModalAnimalAberto: Dispatch<SetStateAction<boolean>>;
  setSalvandoTutor: Dispatch<SetStateAction<boolean>>;
  setSalvandoAnimal: Dispatch<SetStateAction<boolean>>;
  novoTutor: NovoTutorForm;
  setNovoTutor: Dispatch<SetStateAction<NovoTutorForm>>;
  novoAnimal: NovoAnimalForm;
  setNovoAnimal: Dispatch<SetStateAction<NovoAnimalForm>>;
  setNovaRaca: Dispatch<SetStateAction<string>>;
  setGestaoRacasAberta: Dispatch<SetStateAction<boolean>>;
  setRacaEmEdicaoId: Dispatch<SetStateAction<string>>;
  setNomeRacaEmEdicao: Dispatch<SetStateAction<string>>;
  setConsultandoCepTutor: Dispatch<SetStateAction<boolean>>;
  setStatusEnderecoTutor: Dispatch<SetStateAction<string>>;
  ultimoCepConsultadoTutorRef: MutableRefObject<string>;
  consultaCepTutorSequenciaRef: MutableRefObject<number>;
  formData: FormDataAgenda;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
  preencherModalTutor: (tutor?: TutorPanoramaData["tutor"] | null) => void;
  carregarPanoramaTutor: (tutorId: string) => Promise<void>;
}

export function useAcoesCadastroTutorAnimal({
  fortinho,
  setPacientes,
  tutores,
  setTutores,
  clinicas,
  setTutorSelecionado,
  tutorPanorama,
  setModalTutorAberto,
  setModalAnimalAberto,
  setSalvandoTutor,
  setSalvandoAnimal,
  novoTutor,
  setNovoTutor,
  novoAnimal,
  setNovoAnimal,
  setNovaRaca,
  setGestaoRacasAberta,
  setRacaEmEdicaoId,
  setNomeRacaEmEdicao,
  setConsultandoCepTutor,
  setStatusEnderecoTutor,
  ultimoCepConsultadoTutorRef,
  consultaCepTutorSequenciaRef,
  formData,
  setFormData,
  preencherModalTutor,
  carregarPanoramaTutor,
}: EntradaAcoesCadastroTutorAnimal) {
  const abrirModalTutor = () => {
    if (tutorPanorama?.tutor) {
      preencherModalTutor(tutorPanorama.tutor);
    } else {
      setNovoTutor({ ...buildInitialTutorForm(), origem_cadastro: clinicas.find((c) => String(c.id) === formData.clinica_id)?.nome || "" });
      setStatusEnderecoTutor("");
      setConsultandoCepTutor(false);
      ultimoCepConsultadoTutorRef.current = "";
      consultaCepTutorSequenciaRef.current += 1;
    }
    setModalTutorAberto(true);
  };

  const abrirModalAnimal = () => {
    setNovoAnimal(buildInitialAnimalForm(formData.tutor_id));
    setNovaRaca("");
    setGestaoRacasAberta(false);
    setRacaEmEdicaoId("");
    setNomeRacaEmEdicao("");
    setModalAnimalAberto(true);
  };

  const salvarNovoTutor = async () => {
    const nome = novoTutor.nome.trim();
    if (!nome) {
      fortinho.notify({
        title: "Cadastro de tutor",
        message: "Informe o nome do tutor.",
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
      return;
    }

    try {
      setSalvandoTutor(true);
      const payload = {
        nome,
        identificacao_pendente: novoTutor.identificacao_pendente,
        origem_cadastro: novoTutor.origem_cadastro,
        identificacao_observacoes: novoTutor.identificacao_observacoes,
        telefone: novoTutor.telefone || null,
        whatsapp: novoTutor.whatsapp || novoTutor.telefone || null,
        email: novoTutor.email || null,
        cpf: novoTutor.cpf || null,
        cep: novoTutor.cep || null,
        endereco: novoTutor.endereco || null,
        numero: novoTutor.numero || null,
        complemento: novoTutor.complemento || null,
        bairro: novoTutor.bairro || null,
        cidade: novoTutor.cidade || null,
        estado: novoTutor.estado || null,
        latitude: normalizarCoordenadaOpcional(novoTutor.latitude),
        longitude: normalizarCoordenadaOpcional(novoTutor.longitude),
        place_id: novoTutor.place_id || null,
        endereco_normalizado: novoTutor.endereco_normalizado || null,
      };
      const response = novoTutor.id
        ? await api.put(`/tutores/${novoTutor.id}`, payload)
        : await api.post("/tutores", { ...payload, chave_operacao: await chaveOperacaoTutor("agenda-tutor", payload) });

      const tutorId = response?.data?.id;
      const tutorNome = response?.data?.nome || nome;
      if (!tutorId) {
        throw new Error("Nao foi possivel salvar o tutor.");
      }
      concluirOperacaoTutor("agenda-tutor");

      setTutores((prev) => {
        const tutorNormalizado: TutorOption = {
          id: Number(tutorId),
          nome: tutorNome,
          identificacao_pendente: response.data.identificacao_pendente,
          origem_cadastro: response.data.origem_cadastro,
          telefone: novoTutor.telefone || null,
          email: novoTutor.email || null,
          cidade: novoTutor.cidade || null,
          endereco_resumo: resumoEnderecoTutor(novoTutor),
          latitude: normalizarCoordenadaOpcional(novoTutor.latitude),
          longitude: normalizarCoordenadaOpcional(novoTutor.longitude),
          georreferenciado: tutorTemGeorreferenciamento(novoTutor),
        };
        const restantes = prev.filter((item) => item.id !== Number(tutorId));
        return [...restantes, tutorNormalizado].sort((a, b) => a.nome.localeCompare(b.nome));
      });

      setFormData((prev) => ({
        ...prev,
        tutor_id: String(tutorId),
        paciente_id: "",
      }));
      setTutorSelecionado(tutorNome);
      setModalTutorAberto(false);
      setNovoTutor(buildInitialTutorForm());
      setStatusEnderecoTutor("");
      ultimoCepConsultadoTutorRef.current = "";
      consultaCepTutorSequenciaRef.current += 1;
      await carregarPanoramaTutor(String(tutorId));
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      fortinho.notify({
        title: "Erro ao salvar tutor",
        message: extrairMensagemErro(detail),
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
    } finally {
      setSalvandoTutor(false);
    }
  };

  const salvarNovoAnimal = async () => {
    const nomeAnimal = novoAnimal.nome.trim();
    if (!nomeAnimal) {
      fortinho.notify({
        title: "Cadastro de animal",
        message: "Informe o nome do animal.",
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
      return;
    }

    const tutorId = Number.parseInt(novoAnimal.tutor_id || "", 10);
    if (!Number.isFinite(tutorId)) {
      fortinho.notify({
        title: "Cadastro de animal",
        message: "Selecione um tutor para cadastrar o animal.",
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
      return;
    }

    const tutor = tutores.find((item) => item.id === tutorId);
    if (!tutor?.nome) {
      fortinho.notify({
        title: "Cadastro de animal",
        message: "Tutor selecionado nao encontrado.",
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
      return;
    }

    const pesoInformado = (novoAnimal.peso_kg || "").trim().replace(",", ".");
    const pesoKg = pesoInformado ? Number.parseFloat(pesoInformado) : NaN;

    try {
      setSalvandoAnimal(true);
      const payload = {
        nome: nomeAnimal,
        tutor_id: tutor.id,
        especie: (novoAnimal.especie || "").trim() || null,
        raca: novoAnimal.raca || "",
        sexo: novoAnimal.sexo || null,
        peso_kg: Number.isFinite(pesoKg) ? pesoKg : null,
        ...patientAgePayload(novoAnimal),
        microchip: novoAnimal.microchip || "",
        observacoes: novoAnimal.observacoes || "Cadastro via modal de animal na agenda",
      };
      const response = await api.post("/pacientes", { ...payload,
        chave_operacao: await chaveOperacaoTutor("agenda-animal", payload) });

      const novoPacienteId = response?.data?.id;
      if (!novoPacienteId) {
        throw new Error("Nao foi possivel salvar o animal.");
      }
      concluirOperacaoTutor("agenda-animal");

      const pacienteCriado: PacienteOption = {
        id: Number(novoPacienteId),
        nome: response?.data?.nome || nomeAnimal,
        tutor: tutor.nome,
        tutor_id: tutor.id,
        especie: response?.data?.especie || novoAnimal.especie || "",
        raca: response?.data?.raca || novoAnimal.raca || "",
      };

      setPacientes((prev) => {
        const restantes = prev.filter((item) => item.id !== pacienteCriado.id);
        return [...restantes, pacienteCriado].sort((a, b) => a.nome.localeCompare(b.nome));
      });
      setFormData((prev) => ({
        ...prev,
        tutor_id: String(tutor.id),
        paciente_id: String(pacienteCriado.id),
      }));
      setTutorSelecionado(tutor.nome);
      setModalAnimalAberto(false);
      setNovoAnimal(buildInitialAnimalForm(String(tutor.id)));
      await carregarPanoramaTutor(String(tutor.id));
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      fortinho.notify({
        title: "Erro ao salvar animal",
        message: extrairMensagemErro(detail),
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
    } finally {
      setSalvandoAnimal(false);
    }
  };

  return {
    abrirModalTutor,
    abrirModalAnimal,
    salvarNovoTutor,
    salvarNovoAnimal,
  };
}
