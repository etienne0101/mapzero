#!/bin/zsh
set -e
cd "${0:A:h}"
exec .runtime/Godot.app/Contents/MacOS/Godot --path game
