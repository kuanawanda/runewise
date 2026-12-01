# Playtest saves

Backups to load with **Restore a save** on the title screen: choose the file, pick a slot, press Restore, then Continue. Restoring replaces whatever is in that slot.

| File | State | Made with |
|---|---|---|
| `ch1-complete.json` | Hero "Ch1 Done", Lv 6, in Emberfall. Chapter 1 is finished (the Lumen is restored). Every side quest is done except the Old Bridge, whose check failed. The next step is traveling to Brightwater Docks from the map (M). Its learning log holds 36 attempts. | the full Chapter 1 bot on release f86b270 (ch1+ch2) |

Make a fresh one after the game changes:

```sh
EXPORT=playtest/saves/ch1-complete.json SNAP= node scripts/playtest.mjs
```

Then set `save.hero.name` to "Ch1 Done" so it's easy to spot. Check it the way a person would use it:

```sh
node scripts/save-check.mjs <game URL or dist/game.html> playtest/saves/ch1-complete.json ch2 math-2
```

Only bot saves go here, because this repo is public. Real players' saves stay private (docs/cloud-backup.md).
