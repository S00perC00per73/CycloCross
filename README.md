# CycloCross

A 3D cyclo-cross racing game, seen from behind the rider. Race a full field round muddy fields, cobbled climbs, deep sand and a floodlit village, and decide at every obstacle whether to ride it or jump off and run.

**Play in a browser or on a phone:** https://s00perc00per73.github.io/CycloCross/

**Windows PC:** [download the installer](https://github.com/S00perC00per73/CycloCross/releases/latest/download/CycloCross-Windows-Setup.exe). Windows may warn that it doesn't recognise the app, because it isn't signed. Choose **More info**, then **Run anyway**.

**Steam Deck:** [download the app](https://github.com/S00perC00per73/CycloCross/releases/latest/download/CycloCross-SteamDeck.tar.gz) and follow the [installation steps](STEAMDECK.md).

![Dropping into The Pit](screenshots/the-pit.jpg)

## Courses

- **The Cobbled Berg:** a cobbled climb, field bends and deep ruts
- **Village Lights:** a night race under floodlights
- **The Dunes:** deep sand
- **The Citadel:** steep, muddy and full of off-cambers
- **The Pit:** a plunge into sand
- **The New Year's Hill:** bridges, washboard humps, planks and a long muddy hill
- **Castle Park:** up and down a castle hillside, a cobbled yard and a long climb through the woods
- **The Street and the Fields:** a fast, flat lap with yellow ramps, planks, earth mounds and a sprint home through the village
- **The Race Track:** on and off a motor-racing circuit, with painted kerbs, a pine wood and steep hairpins
- **The River Terraces:** three short climbs, steps, planks on a slope and long fast drops
- **The Thirty-Six Steps:** bridges over worn fields, a slippery wood and a long flight of steps
- **The Star Fort:** grass ramparts, scaffold bridges and muddy paths round a moat

The ground is built from real laser-survey heights and map data in Belgium, the Netherlands and the Czech Republic.

## Features

- Single races, or a championship over all twelve courses
- Create your own rider: face, hair, glasses, helmet and more
- One energy budget for the whole race, plus a cost for each obstacle
- Rain, frost, snow and mud, and weather that can turn mid-race
- Ruts to balance in, which riders wear deeper lap by lap
- A choice of tyres and pressures, and a pit bike on a different set
- Slipstreaming, crashes, slides, attacks, cowbells and a noisy crowd
- Graphics that adjust to your PC, or pick a level yourself

## Controls

| Action | Xbox pad | Keyboard |
| --- | --- | --- |
| Pedal, or run | Right trigger | Up arrow |
| Brake | Left trigger | Down arrow |
| Steer, or balance in a rut | D-pad or left stick | Left and right arrows |
| More power | A | Shift |
| Attack, a short all-out burst | Tap A twice | Tap Shift twice |
| Jump off or back on | B | Space |
| Hop the planks, or out of a rut | X | H |
| Look behind (hold) | RB | C |
| Performance number on or off | View | F |
| Pause, restart | Menu, Y | P, R |

### On a phone

Hold the phone sideways and tilt it to steer. Touch buttons pedal, brake, give more power, jump off and hop. If you'd rather not tilt, choose the thumb pad under Options.

## Running it yourself

You need a browser with WebGL 2, such as Chrome or Edge. There is no build step, but browsers won't load the game by double-clicking `index.html`. In this folder run `python3 -m http.server`, then open http://localhost:8000.

## Screenshots

| | |
| --- | --- |
| ![The Cobbled Berg](screenshots/the-cobbled-berg.jpg) | ![The Citadel](screenshots/the-citadel.jpg) |
| ![The Dunes](screenshots/the-dunes.jpg) | ![Village Lights](screenshots/village-lights.jpg) |

## Credits

Teams, riders and sponsors are made up. The game is not connected with any race or organiser. Third-party parts and their licences are in [CREDITS.md](CREDITS.md).
