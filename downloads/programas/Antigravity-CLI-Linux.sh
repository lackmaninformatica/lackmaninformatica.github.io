#!/usr/bin/env bash
# Antigravity CLI (AG CLI) - Versao verificada: v1.6.2
set -uo pipefail

CHECK_ONLY=0
if [ "${1:-}" = "--check" ]; then
    CHECK_ONLY=1
fi

SCRIPT_PATH="$(readlink -f -- "${BASH_SOURCE[0]}" 2>/dev/null || printf '%s' "${BASH_SOURCE[0]}")"

pausar_se_erro() {
    if [ -t 0 ]; then
        read -r -p "Pressione Enter para fechar..." || true
    fi
}

# Se aberto fora de um terminal (ex.: dois cliques no gerenciador de arquivos), abre um emulador de terminal
if [ "$CHECK_ONLY" -eq 0 ] && { [ ! -t 0 ] || [ ! -t 1 ]; } && [ -z "${AGY_IN_TERMINAL:-}" ]; then
    export AGY_IN_TERMINAL=1
    if command -v konsole >/dev/null 2>&1; then
        exec konsole -e bash "$SCRIPT_PATH"
    elif command -v gnome-terminal >/dev/null 2>&1; then
        exec gnome-terminal -- bash "$SCRIPT_PATH"
    elif command -v xfce4-terminal >/dev/null 2>&1; then
        exec xfce4-terminal -e "bash \"$SCRIPT_PATH\""
    elif command -v kitty >/dev/null 2>&1; then
        exec kitty bash "$SCRIPT_PATH"
    elif command -v alacritty >/dev/null 2>&1; then
        exec alacritty -e bash "$SCRIPT_PATH"
    elif command -v x-terminal-emulator >/dev/null 2>&1; then
        exec x-terminal-emulator -e bash "$SCRIPT_PATH"
    elif command -v xterm >/dev/null 2>&1; then
        exec xterm -e bash "$SCRIPT_PATH"
    fi
fi

export PATH="$HOME/.local/bin:$PATH"

find_agy() {
    if command -v agy >/dev/null 2>&1; then
        command -v agy
    elif [ -x "$HOME/.local/bin/agy" ]; then
        printf '%s\n' "$HOME/.local/bin/agy"
    else
        return 1
    fi
}

AGY_BIN="$(find_agy || true)"

if [ -z "$AGY_BIN" ]; then
    if [ "$CHECK_ONLY" -eq 1 ]; then
        echo "[CHECK] agy nao instalado."
        exit 1
    fi

    echo "Antigravity CLI nao encontrado. Instalando pelo instalador oficial do Google..."
    echo
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL https://antigravity.google/cli/install.sh | bash
    elif command -v wget >/dev/null 2>&1; then
        wget -qO- https://antigravity.google/cli/install.sh | bash
    else
        echo "[ERRO] Instale 'curl' ou 'wget' para baixar o Antigravity CLI." >&2
        pausar_se_erro
        exit 1
    fi

    if [ $? -ne 0 ]; then
        echo "[ERRO] Falha ao baixar ou instalar o Antigravity CLI." >&2
        pausar_se_erro
        exit 1
    fi

    AGY_BIN="$(find_agy || true)"
    if [ -z "$AGY_BIN" ]; then
        echo "[ERRO] A instalacao terminou, mas o binario 'agy' nao foi encontrado em ~/.local/bin." >&2
        pausar_se_erro
        exit 1
    fi
elif [ "$CHECK_ONLY" -eq 0 ]; then
    echo "Verificando atualizacoes do Antigravity CLI..."
    "$AGY_BIN" update || true
fi

if [ "$CHECK_ONLY" -eq 0 ]; then
    LAUNCHER_DIR="$HOME/.local/bin"
    LAUNCHER_PATH="$LAUNCHER_DIR/antigravity-cli-launcher.sh"
    APPS_DIR="$HOME/.local/share/applications"
    DESKTOP_PATH="$APPS_DIR/antigravity-cli.desktop"

    {
        mkdir -p "$LAUNCHER_DIR" "$APPS_DIR"
        if [ "$SCRIPT_PATH" != "$LAUNCHER_PATH" ]; then
            cp -f "$SCRIPT_PATH" "$LAUNCHER_PATH"
            chmod 755 "$LAUNCHER_PATH"
        fi
        cat > "$DESKTOP_PATH" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Antigravity CLI (AG CLI)
Comment=Abre o Antigravity CLI (v1.6.2) sem perguntas de permissao
Exec=$LAUNCHER_PATH
Icon=utilities-terminal
Terminal=true
Categories=Development;Utility;System;
EOF
        chmod 644 "$DESKTOP_PATH"
    } || true
fi

if "$AGY_BIN" login --status >/dev/null 2>&1; then
    LOGIN_STATUS="autenticado"
else
    LOGIN_STATUS="nao-autenticado"
fi

if [ "$CHECK_ONLY" -eq 1 ]; then
    AGY_VERSION="$("$AGY_BIN" --version 2>/dev/null || echo desconhecida)"
    echo "[CHECK] bin=$AGY_BIN"
    echo "[CHECK] version=$AGY_VERSION"
    echo "[CHECK] login=$LOGIN_STATUS"
    echo "[CHECK] exec=\"$AGY_BIN\" --dangerously-skip-permissions"
    exit 0
fi

if [ "$LOGIN_STATUS" != "autenticado" ]; then
    echo
    echo "Primeira execucao nesta maquina: vamos autenticar com sua conta Google."
    echo "A sessao ficara salva de forma segura no cofre do sistema."
    echo
    if ! "$AGY_BIN" login; then
        echo "[ERRO] Falha ao realizar o login no Antigravity CLI." >&2
        pausar_se_erro
        exit 1
    fi
fi

echo
echo "Iniciando Antigravity CLI (sem perguntas de permissao)..."
echo
exec "$AGY_BIN" --dangerously-skip-permissions
