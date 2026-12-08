# Tavern Tool

A free, open-source companion for 5th-edition tabletop roleplaying games: character builder and sheet, dice roller, initiative tracker, campaigns with invite links, random world maps and dungeon/battle maps, and a rules reference.

**Live:** https://dnd-tavern-tool.web.app

## Stack
Vite + React + TypeScript, Firebase (Google sign-in, Firestore, Hosting – Spark plan).

```bash
npm install
npm run dev          # local
npm run build && firebase deploy --only hosting,firestore:rules,auth
```

Firestore layout and security rules: `src/lib/types.ts`, `firestore.rules`.

## Content and legal
- This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
- Only SRD content is shipped with this app. Users may import their own content packs (e.g. homebrew JSON); these are stored privately in the user's own Firestore documents and are never bundled or hosted publicly.
- The rules tab links to / embeds the external site https://5e.tools; no data from it is copied into this repository.
- World maps: [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) (MIT License), embedded from its official hosted version.
- Tavern Tool is not affiliated with, endorsed or sponsored by Wizards of the Coast or D&D Beyond. "Dungeons & Dragons" and "D&D Beyond" are trademarks of their owners.

## License
Code: MIT (see `LICENSE`).
