"""Explicit acquisition confirmations used by echo reference comparisons."""

ECHO_REFERENCE_METHOD_VALUES: dict[str, frozenset[str]] = {
    "Pediatria_protocolo": frozenset({"gunther_harrington_2021_sem_sedacao", "outro"}),
    "TAPSE_metodo": frozenset({"modo_m_apical", "2d", "felino_modo_m_anatomico_apical", "outro"}),
    "MAPSE_metodo": frozenset({"felino_modo_m_anatomico_apical_lateral", "felino_modo_m_anatomico_apical_septal", "outro"}),
    "AE_funcao_metodo": frozenset({"felino_modo_m_eixo_curto", "felino_2d_eixo_longo", "outro"}),
    "AE_diametro_metodo": frozenset({"2d_eixo_longo_fim_sistole", "canino_2d_eixo_curto_treibert", "outro"}),
    "Aorta_metodo": frozenset({"pug_aorta_sueco_nao_sedado", "outro"}),
    "VE_volumes_metodo": frozenset({"canino_teichholz_modo_m_serres", "pug_teichholz_modo_m_papilares", "outro"}),
    "Pulmonar_fluxo_metodo": frozenset({"petrus2010_pw_esquerda_cranial", "outro"}),
    "AE_Ao_metodo": frozenset({
        "2d_eixo_curto_diastole_inicial",
        "2d_eixo_curto_diastole_inicial_sueco",
        "outro",
    }),
    "Diastolica_metodo": frozenset({
        "canino_nao_sedado_pw_apical",
        "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo",
        "canino_nao_sedado_pw_apical_schober",
        "canino_nao_sedado_pw_apical_schober_ecg",
        "canino_nao_sedado_pw_apical_schober_clique",
        "felino_adulto_nao_sedado_pw_apical_clique_aortico",
        "felino_adulto_nao_sedado_pw_apical_fim_fluxo",
        "felino_adulto_nao_sedado_pw_clique_aortico",
        "felino_adulto_nao_sedado_pw_fim_fluxo",
        "outro",
    }),
    "Diastolica_ondas": frozenset({"separadas", "fundidas", "nao_confirmadas"}),
    "TDI_metodo": frozenset({
        "felino_pw_anel_lateral", "felino_pw_anel_septal", "outro",
        "canino_pw_anel_septal_choi", "canino_pw_basal_septal_wess",
        "canino_pw_basal_lateral_wess",
        "canino_espectral_anel_lateral_maltes_tsai",
        "canino_tdi_basal_lateral_whippet_stepien",
        "canino_pw_anel_septal_buldogue_frances_vurucu",
    }),
    "TDI_ondas": frozenset({"separadas", "fundidas", "nao_confirmadas"}),
}
