[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200) [![rank](https://make.fun/badge/best-survival-game-20261130-2200/cosmiklispos-design/survival-emberwild/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200) [![reward](https://make.fun/badge/best-survival-game-20261130-2200/cosmiklispos-design/survival-emberwild/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberwild — Survive the Night

A complete survival game for the [make.fun bounty](https://make.fun/bounty/best-survival-game-20261130-2200): gather wood, stone and berries by day, build a campfire and a shelter before dark, and survive the wolves that hunt at night. Eat to stay fed, stay by the fire to stay alive. Original art, sounds and names — everything drawn in code, no assets, no network.

## How to play

- **WASD / arrow keys** — move
- **E (hold)** — gather wood from pines, stone from rocks, berries from bushes
- **1** — eat a berry (+hunger, +health)
- **2** — build a campfire (5 wood + 3 stone): its light drives wolves back and heals you
- **3** — build a shelter (8 wood): a safe, healing place to stand
- **P** — pause

Survive as many days as you can. Hunger drains all day; at zero you starve. Wolves come out at night and bite — a campfire is the only thing they fear. At dawn the forest regrows.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only: `game/index.html` opens in desktop Chrome and plays with no network request.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
