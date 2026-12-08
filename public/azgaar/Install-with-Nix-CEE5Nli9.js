var e=`The desktop app ships as an AppImage, a \`.deb\`, a Windows installer and a macOS\r
\`.dmg\` from the [releases page](https://github.com/Azgaar/Fantasy-Map-Generator/releases).\r
Nix users do not need any of them: the flake builds the same app and installs it\r
like any other package.\r
\r
Everything below needs flakes enabled. On NixOS put this in your configuration:\r
\r
\`\`\`nix\r
nix.settings.experimental-features = [ "nix-command" "flakes" ];\r
\`\`\`\r
\r
On other distributions, add \`experimental-features = nix-command flakes\` to\r
\`~/.config/nix/nix.conf\`.\r
\r
## Just run it\r
\r
Downloads, builds and launches in one step, leaving nothing installed:\r
\r
\`\`\`sh\r
nix run github:Azgaar/Fantasy-Map-Generator\r
\`\`\`\r
\r
The first run takes a few minutes — mostly fetching Electron's ~250 MB runtime\r
from \`cache.nixos.org\`. Later runs start instantly.\r
\r
## Install it\r
\r
\`\`\`sh\r
nix profile install github:Azgaar/Fantasy-Map-Generator\r
\`\`\`\r
\r
This puts \`fantasy-map-generator\` on your \`PATH\` and installs a desktop entry, so\r
it also appears in your application launcher.\r
\r
To update, upgrade and uninstall:\r
\r
\`\`\`sh\r
nix profile upgrade fantasy-map-generator\r
nix profile list                            # find the index or name\r
nix profile remove fantasy-map-generator\r
\`\`\`\r
\r
## Add it to a NixOS system\r
\r
Add the flake as an input and pull the package into \`systemPackages\`:\r
\r
\`\`\`nix\r
{\r
  inputs = {\r
    nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";\r
    fantasy-map-generator.url = "github:Azgaar/Fantasy-Map-Generator";\r
  };\r
\r
  outputs = { nixpkgs, fantasy-map-generator, ... }: {\r
    nixosConfigurations.myhost = nixpkgs.lib.nixosSystem {\r
      system = "x86_64-linux";\r
      modules = [\r
        ./configuration.nix\r
        {\r
          environment.systemPackages = [\r
            fantasy-map-generator.packages.x86_64-linux.default\r
          ];\r
        }\r
      ];\r
    };\r
  };\r
}\r
\`\`\`\r
\r
Home Manager is the same idea with \`home.packages\` instead of\r
\`environment.systemPackages\`.\r
\r
The flake pins its own nixpkgs, so the app is built against that rather than\r
your system's. That costs a little disk and buys a build that does not break when\r
your channel moves.\r
\r
## Build from a local checkout\r
\r
\`\`\`sh\r
nix build                          # result/ symlinks the built app\r
./result/bin/fantasy-map-generator\r
\`\`\`\r
\r
\`nix develop\` is a different thing — a shell with Node and the dev tooling for\r
working on the source, not a way to run the packaged app. See\r
[Run FMG locally](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Run-FMG-locally).\r
\r
## What you get\r
\r
A wrapper around nixpkgs' \`electron_43\` running the renderer built from this\r
repo. It is the same code as the AppImage, assembled by Nix instead of by\r
electron-builder, which means:\r
\r
- **No self-updating.** The in-app updater is inactive: a Nix store path is\r
  read-only, and an app that rewrites itself would defeat the point. Update\r
  through Nix, as above.\r
- **No bundled Chromium.** Electron comes from \`cache.nixos.org\` and is shared\r
  with every other Electron app on your system, instead of a private copy inside\r
  an AppImage.\r
- **Your maps are unaffected.** They live in\r
  \`~/.config/fantasy-map-generator\`, outside the store, and survive updates and\r
  uninstalls. The AppImage and the Nix build read the same directory, so you can\r
  switch between them without losing anything.\r
\r
## Platform support\r
\r
Linux only. \`x86_64-linux\` is what the package is built and tested on;\r
\`aarch64-linux\` is exposed and evaluates, but has not been run.\r
\r
macOS is deliberately excluded. The package wraps a bare Electron binary, which\r
is not a macOS \`.app\` bundle — the dock, the menu bar and file associations all\r
expect one. Use the \`.dmg\` from the releases page instead. (\`nix develop\` still\r
works on macOS for development.)\r
\r
## Troubleshooting\r
\r
**\`error: experimental Nix feature 'nix-command' is disabled\`** — enable flakes,\r
see the top of this page.\r
\r
**\`error: flake 'github:...' does not provide attribute 'packages.x86_64-darwin.default'\`**\r
— you are on macOS; see Platform support.\r
\r
**The window is blank, or fails on a Wayland session** — force X11 through\r
XWayland:\r
\r
\`\`\`sh\r
NIXOS_OZONE_WL= fantasy-map-generator\r
\`\`\`\r
\r
The wrapper enables native Wayland only when \`NIXOS_OZONE_WL\` is set, so\r
clearing it falls back to XWayland.\r
\r
**Stale build after pulling** — Nix caches by flake revision. Refresh it:\r
\r
\`\`\`sh\r
nix run --refresh github:Azgaar/Fantasy-Map-Generator\r
\`\`\`\r
`;export{e as default};