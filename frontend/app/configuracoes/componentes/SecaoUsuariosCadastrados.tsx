"use client";

// Aba Usuários: lista de usuários cadastrados.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import type { UsuarioSistema } from "../tipos";

type SecaoUsuariosCadastradosProps = {
  carregarUsuariosPermissoes: () => Promise<void>;
  carregandoUsuarios: boolean;
  erroUsuarios: string;
  usuariosSistema: UsuarioSistema[];
  formatarDataHora: (valor?: string | null | undefined) => string;
  editarUsuario: (usuario: UsuarioSistema) => void;
  desativarUsuario: (usuario: UsuarioSistema) => Promise<void>;
};

export default function SecaoUsuariosCadastrados({ carregarUsuariosPermissoes, carregandoUsuarios, erroUsuarios, usuariosSistema, formatarDataHora, editarUsuario, desativarUsuario }: SecaoUsuariosCadastradosProps) {
  return (
    <>
      <div className="fc-settings-card xl:col-span-2">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Usuarios cadastrados</h3>
          <button
            onClick={carregarUsuariosPermissoes}
            type="button"
            disabled={carregandoUsuarios}
            className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            {carregandoUsuarios ? "Atualizando..." : "Atualizar"}
          </button>
        </div>

        {erroUsuarios ? (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {erroUsuarios}
          </div>
        ) : null}

        {carregandoUsuarios ? (
          <div className="py-8 text-center text-gray-500">Carregando usuarios...</div>
        ) : usuariosSistema.length === 0 ? (
          <div className="py-8 text-center text-gray-500">
            Nenhum usuario encontrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Nome</th>
                  <th className="text-left px-3 py-2 font-medium">E-mail</th>
                  <th className="text-left px-3 py-2 font-medium">Papeis</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium">Ultimo acesso</th>
                  <th className="text-right px-3 py-2 font-medium">Acoes</th>
                </tr>
              </thead>
              <tbody>
                {usuariosSistema.map((usuario) => (
                  <tr key={usuario.id} className="border-t border-gray-100">
                    <td className="px-3 py-2 text-gray-900">{usuario.nome}</td>
                    <td className="px-3 py-2 text-gray-700">{usuario.email}</td>
                    <td className="px-3 py-2 text-gray-700">
                      {usuario.papeis?.length ? usuario.papeis.join(", ") : "-"}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          usuario.ativo === 1
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {usuario.ativo === 1 ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-700">
                      {formatarDataHora(usuario.ultimo_acesso)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => editarUsuario(usuario)}
                          className="px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          Editar
                        </button>
                        {usuario.ativo === 1 ? (
                          <button
                            onClick={() => desativarUsuario(usuario)}
                            className="px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Desativar
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
