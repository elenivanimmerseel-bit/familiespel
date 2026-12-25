# Feestspel voor de kids

## Bestanden
- `index.html` : het grote scherm (tv of laptop)
- `speler.html` : de gsm-controller (open je via de QR-code)
- `js/net.js` : verbinding gsm en scherm (PeerJS)
- `relay.js` : reserveverbinding voor gsm's die het scherm niet rechtstreeks bereiken (versleuteld, via een gratis MQTT-server)
- `vendor/` : PeerJS en de QR-code-maker, lokaal zodat er niets van een andere site moet laden
- `js/host.js` : startscherm, stemrad, uitslag, scores
- `js/speler.js` : wat de gsm toont
- `uitleg.js` : korte uitleg per spel op de gsm (filmpje en voorgelezen zin). Aanpassen als de besturing van een spel verandert.
- `katapult.js` en `katapult.css` : de katapult op de gsm (eendjes)
- `gebaren.js` en `gebaren.css` : de bewegingen op de gsm voor piñata, skiën, vissen en sprookje
- `vast.js` : houdt de gsm op het spel (volledig scherm op Android, terugknop, zoom) en de knoppen die je even moet inhouden
- `js/art.js` : alle tekeningen (figuurtjes, spelplaatjes). Uiterlijk aanpassen kan hier.
- `fig/` : de 3D-beelden (figuurtjes, spelplaatjes, prijzen, achtergrond), klaar om te tonen
- `beeld.js` : zet de achtergronden (`fig/veld-*`) en losse dingen (`fig/los-*`) in de spellen. `tools/velden.py` en `tools/sprook.py` (het sprookje) maken ze, `tools/kies.py` maakt de keuzeplaatjes, `tools/uitbeeld.py` en `tools/uitleg.py` maken de uitleg op de gsm, `tools/webp-velden.py` verkleint ze.
- `tools/figuren.py` en `tools/plaatjes.py` : maken de beelden in `fig/` met Blender. Kapsel, kleur, baard enzovoort staan bovenaan in `figuren.py`. Het spel zelf heeft deze map niet nodig.
- `js/sound.js` : geluidjes, en het starten en stoppen van de muziek
- `js/music.js` : de liedjes en instrumenten (live gemaakt, geen bestanden). Een melodie aanpassen kan hier, noot per noot.
- `js/games.js` : lijst van de vijf spellen
- `js/games/pinata.js` : spel 1
- `js/storage.js` : lege plek voor de latere top 3
- `stem/` : de gesproken zinnen buiten het kasteel, twee per spel. `tekst.js` : de zinnen, `<code>.mp3` : de opname, `stem.js` : speelt ze af. Een zin vervangen kan door een nieuw bestand met dezelfde naam te plaatsen, of met `tools/stem.py`

## Speurspel in het kasteel (het spel van Tante Neni)
- `kasteel/kamers.js` : de zes kamers, met wat er open kan en waar. `kasteel/zaak.js` : wie de dief is, de aanwijzingen en wat waar ligt (elke keer anders)
- `kasteel/tv.js` : spelverloop op de tv, `kasteel/gsm.js` : schermen op de gsm, `kasteel/delen.js` : verdachten en tekeningen, `kasteel/tekst.js` : de zinnen
- `ka-<code>.mp3` : de opnames van Tante Neni bij `kasteel/tekst.js`, geknipt uit één lange opname met `tools/stem.py`. Ontbreekt er een, dan blijft het even stil
- `kasteel/proef.html` : uitproberen met tv en één gsm op één scherm
- `sprookje.js`, `sprookje-tekst.js` en de opnames `sp-*.m4a` zijn van het vorige verhaal. Ze worden niet meer gestart, maar blijven bewaard

## Testen op de laptop
In deze map: `python3 -m http.server 8000` en open `http://localhost:8000/`.
- Klik op de QR-code: er opent een extra "gsm" in een nieuw tabblad.
- Zonder internet: `http://localhost:8000/?local=1` (alles via tabbladen in dezelfde browser).

## Online zetten (GitHub Pages)
Alle bestanden in een GitHub-repository zetten, Pages aanzetten. Geen server nodig.

## De 3D-beelden opnieuw maken
Nodig: Python 3.11 met `pip install bpy==4.5.18 pillow`. In de map `tools`:
- `python figuren.py uit kind1,kind2 happy,joy,dizzy,rug` maakt png-beelden (`rug` = van achteren gezien). Bestaande beelden slaat hij over.
- `python plaatjes.py uit pinata,feest` maakt de spelplaatjes, prijzen en achtergrond. Zonder namen maakt hij ze allemaal.
- `python eiland.py eiland.png 32 1920` maakt het eiland van het startscherm (de bouwstenen staan in `wereld.py`). Waar de familie op het eiland staat, regel je met `PLEK` in `host.js`.
- `python webp.py uit ../fig` zet de png's om naar kleine webp-bestanden met de juiste naam.

## De 3D-race (spel 2)
- `fiets.js` : het spel zelf (rijden, voorwerpen, camera's, punten)
- `fiets-baan.js` : het parcours en wat er op de weg ligt. Bochten, schansen en sterren aanpassen kan hier.
- `fiets-wereld.js` : het dorp in 3D (huizen, dijk, water, bomen)
- `fiets-details.js` : kliffen, watervallen, poorten, stenen borden, mos, nevel en marktkraampjes
- `fiets-vacht.js` : zachte vacht voor de schapen, de konijnen en de wollige truien
- `fiets-figuur.js` : de familie in 3D op de fiets, in dezelfde stijl als de beelden in `fig/` (kleuren komen uit `art.js`)
- `fiets-kit.js` en `fiets-plaatjes.js` : bouwdoos en plaatjes
- `stuur.js` en `stuur.css` : de gsm als stuur, dwars vasthouden (kantelen, schudden, of slepen met de vinger), met een korte oefening voor de start
- `houvast.js` : de plaatjes die tonen hoe je de gsm vasthoudt
- `fiets-2d.js` : de vorige getekende versie, start vanzelf als het scherm geen 3D aankan
- `vendor/three.min.js` : Three.js 0.188 (MIT-licentie), enkel de gebruikte delen
- Testen op de laptop: tik op de startknop, stuur met de pijltjes, spatie = voorwerp.
