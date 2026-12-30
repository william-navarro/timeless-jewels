# Timeless Jewels

A timeless jewel calculator for **Path of Exile 1 and Path of Exile 2**, that works offline.

![Path of Exile 1, Glorious Vanity](docs/poe1.png)

## Use it

**Installer (Windows 10 and 11):** download `Timeless-Jewels-Setup` from the [latest release](https://github.com/william-navarro/timeless-jewels/releases/latest). It installs for your user only, without administrator rights. The program is not signed, so Windows may warn you the first time.

The program checks this repository for a new version when it opens and every 6 hours. It downloads the new version, checks its SHA-256 and installs it when you click *Restart and update* or when you close the window. Your saved jewels stay. That check and the trade links you click are the only things that use the internet.

**No installer:** download `Timeless Jewels.html` and open it in Chrome or Edge.

- **POE 1 | POE 2**: the switch in the top-right corner changes the tree and the jewels.
- **I have a jewel**: type the number on the jewel (or copy the item in the game with Ctrl+C and paste it), click a socket and see what every passive becomes.
- **Find a jewel**: pick the effects you want, with a minimum for each one, in one socket or in all of them. The best numbers come first, with links to the official trade site.
- **Ignore passives**: click a passive you won't allocate and it stops counting.
- **Saved**: keep jewels and searches with a name. They stay on your computer. *Copy list* and *Paste list* take them to another one.
- **Ctrl+F**: find a passive by its original name or by the name the jewel gives it.

## Supported

| Game | Tree | Jewels |
| --- | --- | --- |
| PoE 1 | 3.30 | Glorious Vanity, Lethal Pride, Brutal Restraint, Militant Faith, Elegant Hubris, Heroic Tragedy, Festering Vengeance, Extinguishing Grasp, Baleful Dominion, Destructive Aspiration |
| PoE 2 | 1.0 | Heroic Tragedy, Undying Hate |

Known limits:

- Reclaimed Malevolence (PoE 1), which changes ascendancy passives, is not included.
- Desecrated modifiers (PoE 2) are not included.
- The four PoE 1 Abyss jewels spread along the tree instead of using a circle. Patch 3.30 added hidden passives next to the six Large sockets, and the path from those sockets has not been confirmed in the game yet. The page says so when it matters.

## Build

Needs Python 3 only:

```
python -X utf8 fonte/montar.py
```

The installer needs Windows and Inno Setup 6: `programa/compilar.ps1`. To publish, change `versao.txt`, commit, push and run `programa/publicar.ps1`.

The code is in `fonte/`: `app.js` (page), `busca.js` (search worker), `motor.js` and `motor1.js` (the calculation for each game), `dados/` (trees, effects and icons). After a new tree or league:

- new league: change `ligas` in `app.js`;
- new PoE 1 tree: `extrair1.py`, then `icones1.py`, then `montar.py`;
- new PoE 2 tree: `extrair.py`, then `icones.py`, then `montar.py`.

`teste-motor.mjs` and `teste-motor1.mjs` compare the calculation with public reference tables (over 33 million PoE 1 results, no differences).

## Credits

- Trees: Grinding Gear Games and [Path of Building Community](https://github.com/PathOfBuildingCommunity) (MIT)
- PoE 2 effects: [Timeless Atlas](https://github.com/Ehco/timeless-atlas) by Ehco (MIT)
- PoE 1 game tables: [timeless-jewels](https://github.com/Vilsol/timeless-jewels) by Vilsol (GPL-3.0)
- Abyss jewel paths: Parazeya, [poeqol.com](https://poeqol.com) (MIT)
- Icon names and Abyss jewel icons: [poedb](https://poedb.tw) and [poe2db](https://poe2db.tw)
- Formula: published by [FrZRyZe](https://github.com/FrZRyZe/poe2-timeless-jewels) and the community, on the TinyMT generator by Mutsuo Saito and Makoto Matsumoto. The code here is our own
- Installed program: Microsoft Edge WebView2 (BSD), Inno Setup

## License

The code is under the [GNU GPL, version 3](LICENSE). The licenses of the other projects are in `fonte/licencas.txt` and in the About window.

**The GPL does not cover the game images, icons, names and texts in this repository.** They belong to Grinding Gear Games and no rights to them are granted here. This tool is free, with no ads.

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
