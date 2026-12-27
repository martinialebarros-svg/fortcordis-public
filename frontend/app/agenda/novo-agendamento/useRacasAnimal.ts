"use client";

// Catálogo de raças da janela de novo agendamento: raças próprias e ajustes
// por espécie, salvos no navegador, e a gestão delas no cadastro do animal.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto de cada parte é o mesmo.

import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import {
  addRacaCustomPorEspecie,
  editarRacaCatalogo,
  excluirRacaCatalogo,
  getRacaOptions,
  getRacasCatalogo,
  loadAjustesRacasPorEspecie,
  loadRacasCustomPorEspecie,
  saveAjustesRacasPorEspecie,
  saveRacasCustomPorEspecie,
  type AjustesRacasPorEspecie,
  type RacasCustomPorEspecie,
} from "@/lib/racas";
import type { NovoAnimalForm } from "./tipos";
import { nomesDeRacaIguais } from "./utilitarios";

export function useRacasAnimal(
  novoAnimal: NovoAnimalForm,
  setNovoAnimal: Dispatch<SetStateAction<NovoAnimalForm>>,
  fortinho: ReturnType<typeof useFortinho>,
) {
  const [novaRaca, setNovaRaca] = useState("");
  const [racasCustomPorEspecie, setRacasCustomPorEspecie] = useState<RacasCustomPorEspecie>({});
  const [ajustesRacasPorEspecie, setAjustesRacasPorEspecie] = useState<AjustesRacasPorEspecie>({});
  const [racasLoaded, setRacasLoaded] = useState(false);
  const [gestaoRacasAberta, setGestaoRacasAberta] = useState(false);
  const [racaEmEdicaoId, setRacaEmEdicaoId] = useState("");
  const [nomeRacaEmEdicao, setNomeRacaEmEdicao] = useState("");

  const racasCatalogo = getRacasCatalogo(
    novoAnimal.especie,
    racasCustomPorEspecie[novoAnimal.especie] || [],
    ajustesRacasPorEspecie,
  );

  const opcoesRacaAnimal = getRacaOptions(
    novoAnimal.especie,
    novoAnimal.raca,
    racasCustomPorEspecie[novoAnimal.especie] || [],
    ajustesRacasPorEspecie,
  );

  const racaSelecionadaNoCatalogo = racasCatalogo.find(
    (raca) => raca.nome === novoAnimal.raca,
  );

  useEffect(() => {
    setRacasCustomPorEspecie(loadRacasCustomPorEspecie());
    setAjustesRacasPorEspecie(loadAjustesRacasPorEspecie());
    setRacasLoaded(true);
  }, []);

  useEffect(() => {
    if (!racasLoaded) return;
    saveRacasCustomPorEspecie(racasCustomPorEspecie);
  }, [racasCustomPorEspecie, racasLoaded]);

  useEffect(() => {
    if (!racasLoaded) return;
    saveAjustesRacasPorEspecie(ajustesRacasPorEspecie);
  }, [ajustesRacasPorEspecie, racasLoaded]);

  const cadastrarRacaAnimal = () => {
    const nome = novaRaca.trim();
    if (!nome) return;

    const racaExistente = racasCatalogo.find((raca) => nomesDeRacaIguais(raca.nome, nome));
    if (racaExistente) {
      setNovoAnimal((prev) => ({ ...prev, raca: racaExistente.nome }));
      setNovaRaca("");
      fortinho.notify({
        title: "Raça já cadastrada",
        message: `${racaExistente.nome} já está disponível para ${novoAnimal.especie.toLowerCase()}.`,
        mood: "happy",
        gesture: "idle",
      });
      return;
    }

    setRacasCustomPorEspecie((prev) => addRacaCustomPorEspecie(prev, novoAnimal.especie, nome));
    setNovoAnimal((prev) => ({ ...prev, raca: nome }));
    setNovaRaca("");
  };

  const iniciarEdicaoRacaAnimal = () => {
    if (!racaSelecionadaNoCatalogo) return;
    setRacaEmEdicaoId(racaSelecionadaNoCatalogo.id);
    setNomeRacaEmEdicao(racaSelecionadaNoCatalogo.nome);
  };

  const salvarEdicaoRacaAnimal = () => {
    const nome = nomeRacaEmEdicao.trim();
    const racaEmEdicao = racasCatalogo.find((raca) => raca.id === racaEmEdicaoId);
    if (!nome || !racaEmEdicao) return;

    const duplicada = racasCatalogo.some(
      (raca) => raca.id !== racaEmEdicao.id && nomesDeRacaIguais(raca.nome, nome),
    );
    if (duplicada) {
      fortinho.notify({
        title: "Raça já cadastrada",
        message: "Escolha um nome diferente para a raça.",
        mood: "alert",
        gesture: "idle",
      });
      return;
    }

    const atualizado = editarRacaCatalogo(
      racasCustomPorEspecie,
      ajustesRacasPorEspecie,
      novoAnimal.especie,
      racaEmEdicao,
      nome,
    );
    setRacasCustomPorEspecie(atualizado.racasCustomPorEspecie);
    setAjustesRacasPorEspecie(atualizado.ajustesPorEspecie);
    setNovoAnimal((prev) => ({ ...prev, raca: nome }));
    setRacaEmEdicaoId("");
    setNomeRacaEmEdicao("");
  };

  const excluirRacaAnimal = async () => {
    if (!racaSelecionadaNoCatalogo) return;

    const confirmou = await fortinho.confirm({
      title: "Excluir raça do catálogo",
      message:
        `Deseja excluir ${racaSelecionadaNoCatalogo.nome} das opções de ${novoAnimal.especie.toLowerCase()}? ` +
        "Os animais já cadastrados não serão alterados.",
      mood: "alert",
      gesture: "idle",
      confirmLabel: "Excluir raça",
      cancelLabel: "Cancelar",
    });
    if (!confirmou) return;

    const atualizado = excluirRacaCatalogo(
      racasCustomPorEspecie,
      ajustesRacasPorEspecie,
      novoAnimal.especie,
      racaSelecionadaNoCatalogo,
    );
    setRacasCustomPorEspecie(atualizado.racasCustomPorEspecie);
    setAjustesRacasPorEspecie(atualizado.ajustesPorEspecie);
    setNovoAnimal((prev) => ({ ...prev, raca: "" }));
    setRacaEmEdicaoId("");
    setNomeRacaEmEdicao("");
  };

  return {
    novaRaca,
    gestaoRacasAberta,
    racaEmEdicaoId,
    nomeRacaEmEdicao,
    setNovaRaca,
    setGestaoRacasAberta,
    setRacaEmEdicaoId,
    setNomeRacaEmEdicao,
    opcoesRacaAnimal,
    racaSelecionadaNoCatalogo,
    cadastrarRacaAnimal,
    iniciarEdicaoRacaAnimal,
    salvarEdicaoRacaAnimal,
    excluirRacaAnimal,
  };
}
