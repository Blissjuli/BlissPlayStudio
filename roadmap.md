# Roadmap — BlissPlay Studio

## Scratch Workspace Tooling (current pass)

Done:
- Canvas zoom (−/+, % readout, reset) on the scripts canvas
- Clean up blocks — auto-arrange script stacks into tidy columns
- Right-click context menus — Duplicate block / Add comment / Delete block / Help
- Block comments — yellow sticky notes, collapsible, emitted as `//` comments in generated code
- Costume system — multiple costumes per sprite + `next costume` block (codegen + editor + inspector)
- Add-sprite affordances — Paint / Upload / Surprise / Library
- Sound library picker — 10 named sounds with icons
- Variable watchers — on-stage HUD for score/health
- Stage presentation — inline play on the stage (no modal) with pause/restart/stop

Planned:
- **My Blocks (custom blocks)** — user-defined custom blocks/procedures with parameters,
  reusable across a project. Documented only; not built in this pass. Requires a new
  `procedure` concept in `ProjectDoc` (signature + definition, `define * block` hat) plus
  codegen emission of plain JS functions and call-site expansion.