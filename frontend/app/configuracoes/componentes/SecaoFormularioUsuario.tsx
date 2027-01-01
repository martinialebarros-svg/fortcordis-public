"use client";

// Aba Usuários: formulário de novo usuário ou de edição.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Save, X } from "lucide-react";
import type { PapelSistema, UsuarioForm } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type SecaoFormularioUsuarioProps = {
  modoEdicaoUsuario: boolean;
  usuarioForm: UsuarioForm;
  setUsuarioForm: Dispatch<SetStateAction<UsuarioForm>>;
  papeisSistema: PapelSistema[];
  alternarPapelFormulario: (nomePapel: string) => void;
  salvarUsuarioSistema: () => Promise<void>;
  salvandoUsuarioSistema: boolean;
  limparFormularioUsuario: () => void;
};

export default function SecaoFormularioUsuario({ modoEdicaoUsuario, usuarioForm, setUsuarioForm, papeisSistema, alternarPapelFormulario, salvarUsuarioSistema, salvandoUsuarioSistema, limparFormularioUsuario }: SecaoFormularioUsuarioProps) {
  return (
    <>
      <div className="fc-settings-card xl:col-span-1">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {modoEdicaoUsuario ? "Editar usuario" : "Novo usuario"}
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          Defina os dados de acesso e os papeis do usuario no sistema.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nome
            </label>
            <input
              type="text"
              value={usuarioForm.nome}
              onChange={(e) => setUsuarioForm((prev) => ({ ...prev, nome: e.target.value }))}
              placeholder="Nome completo"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              E-mail
            </label>
            <input
              type="email"
              value={usuarioForm.email}
              onChange={(e) => setUsuarioForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="usuario@email.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Senha {modoEdicaoUsuario && <span className="text-gray-400">(opcional)</span>}
            </label>
            <input
              type="password"
              value={usuarioForm.senha}
              onChange={(e) => setUsuarioForm((prev) => ({ ...prev, senha: e.target.value }))}
              placeholder={modoEdicaoUsuario ? "Preencha para trocar a senha" : "Senha inicial"}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="usuario_ativo"
              type="checkbox"
              checked={usuarioForm.ativo}
              onChange={(e) => setUsuarioForm((prev) => ({ ...prev, ativo: e.target.checked }))}
              className="w-4 h-4 text-teal-600"
            />
            <label htmlFor="usuario_ativo" className="text-sm text-gray-700">
              Usuario ativo
            </label>
          </div>

          <div>
            <p className="block text-sm font-medium text-gray-700 mb-2">Papeis</p>
            <div className="space-y-2 max-h-36 overflow-auto pr-1">
              {papeisSistema.length === 0 && (
                <p className="text-sm text-gray-400">Nenhum papel disponivel.</p>
              )}
              {papeisSistema.map((papel) => (
                <label key={papel.id} className="flex items-start gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={usuarioForm.papeis.includes(papel.nome)}
                    onChange={() => alternarPapelFormulario(papel.nome)}
                    className="mt-0.5 w-4 h-4 text-teal-600"
                  />
                  <span>
                    <span className="font-medium">{papel.nome}</span>
                    {papel.descricao ? (
                      <span className="block text-xs text-gray-500">{papel.descricao}</span>
                    ) : null}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={salvarUsuarioSistema}
            disabled={salvandoUsuarioSistema}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {salvandoUsuarioSistema
              ? "Salvando..."
              : modoEdicaoUsuario
                ? "Atualizar usuario"
                : "Criar usuario"}
          </button>

          <button
            onClick={limparFormularioUsuario}
            type="button"
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <X className="w-4 h-4" />
            Limpar
          </button>
        </div>
      </div>
    </>
  );
}
