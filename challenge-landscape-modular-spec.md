# Modulaire Challenge-landschappen: technische voorbereiding

Dit document legt de toekomstige indeling vast voor transparente landschaplagen. De zes bestaande complete landschapafbeeldingen en hun halteposities blijven ongewijzigd. Er worden in deze fase geen illustraties toegevoegd en geen prototypeweergave gewijzigd.

## Eerste proef

De eerste proef is de combinatie:

- Wereld: Artistiek + Wetenschappelijk
- Leerjaarstijl: 3–6
- Voorbeeld: een mysterieus, schilderachtig berglandschap met een natuurlijk kronkelend pad

De bestaande complete fallback blijft staan:

`backgrounds/Challenge-achtergronden/Artistiek + Wetenschappelijk · LJ 3–6.png`

## Vier onafhankelijke lagen

De lagen worden in deze volgorde samengesteld:

1. **Basislandschap** (`basis.png`)
   - Schilderachtige natuur, bergen, heuvels, afstand en een herkenbaar kronkelpad.
   - Bevat geen tekst, cijfers, knoppen, avatar of andere interactieve elementen.
2. **Artistieke laag** (`werelden/artistiek.png`)
   - Schilderkunstenaar of schildersdecor, muziek en creatieve elementen op vaste locaties.
3. **Wetenschappelijke laag** (`werelden/wetenschappelijk.png`)
   - Onderzoeksinstrumenten, observaties, een sterrenwacht en subtiele wetenschappelijke details.
4. **Sfeerlaag** (`sfeer.png`)
   - Alleen transparante nevel, zonlicht, schaduw en lichteffecten.
   - Mag het pad nooit volledig of substantieel onleesbaar maken.

De faseknoppen, de acht fasegetallen en de avatar blijven afzonderlijke HTML-elementen boven alle beeldlagen.

## Eenduidige canvasafspraak

Alle toekomstige lagen gebruiken exact:

- Formaat: 1920 × 1080 pixels
- Verhouding: 16:9
- Bestandstype: transparante PNG
- Modus: `RGBA`
- Origin: linkerbovenhoek `(0, 0)`
- Geen tekst, cijfers, faseknoppen of avatars
- Geen vaste uitrekking, padding, reflectie, crop of afwijkende uitsnijding per laag
- Geen externe afbeeldingsbronnen
- Afbeeldingen worden uitsluitend met een 100%-canvaslaag in het beeldvlak geplaatst

Het prototype gebruikt CSS-aspectverhouding en percentages. Elke laag wordt met dezelfde absolute canvaspositie op de kaart geplaatst. Op desktop, tablet en mobiel moet hetzelfde beeldvlak behouden blijven. Mobiele percentages en faseknoppen mogen niet verschuiven; alleen de zichtbare schaal van het hele 16:9-vlak verandert.

De huidige complete afbeeldingen hebben andere afmetingen en worden alleen als fallback weergegeven. Ze worden niet omgeschaald naar 1920 × 1080 als laag.

## Haltes en plaatsing

De bestaande acht halteposities voor Artistiek + Wetenschappelijk, leerjaar 3–6, blijven exact:

| Fase | Naam | Positie op het 16:9-vlak |
|---:|---|---|
| 1 | Voorbereiden | 50% breedte, 94% hoogte |
| 2 | Startgesprek | 44% breedte, 89% hoogte |
| 3 | Feedback verwerken | 38% breedte, 81% hoogte |
| 4 | Uitvoeren | 40% breedte, 72% hoogte |
| 5 | Feedbackmoment | 48% breedte, 69% hoogte |
| 6 | Feedbackgesprek | 57% breedte, 65% hoogte |
| 7 | Verder verbeteren | 65% breedte, 61% hoogte |
| 8 | Afronden | 59% breedte, 55% hoogte |

Voorbeelden van toekomstige modulaire pixelposities op 1920 × 1080 zijn:

| Element | Midden op 1920 × 1080 |
|---|---|
| Artistieke schilderplek | `(380, 660)` |
| Artistiek muziekelement | `(520, 790)` |
| Wetenschappelijke instrumenten | `(1180, 700)` |
| Kleine sterrenwacht | `(1500, 430)` |
| Sfeervol lichtpunt | `(960, 280)` |
| Nevel boven het middenpad | `(960, 520)` |

Deze zones zijn een plaatsingsadvies en nog geen definitief beeldontwerp. Geen object mag een faseknop, de zichtbare route of de tekstlaag in HTML bedekken.

## Leeftijdsstijl

### Leerjaar 1–2

- Warmer licht en speelse, toch rustige kleurwaarden.
- Minder scherpe contrasten en meer vriendelijk organische vormen.
- Geen kinderachtige beloningen, punten of spelknoppen.
- Kritieke gedeelten van het pad moeten extra veel open ruimte behouden.

### Leerjaar 3–6

- Filmmatig, mysterieuzer en epischer.
- Organische bergen, nevel, vulkanische of verre fantasy-elementen en donkere maar leesbare contrasten.
- Artistieke en wetenschappelijke details mogen zowel subtiel als herkenbaar zijn.
- De padbeweging blijft natuurlijk kronkelend en nooit rechte geometrie.

## Voorgestelde assetmap

```text
backgrounds/
  Challenge-achtergronden/
    modulair/
      lj-3-6/
        basis.png
        sfeer.png
        werelden/
          artistiek.png
          wetenschappelijk.png
```

Voor leerjaar 1–2 kan parallel dezelfde structuur worden gebruikt:

```text
modulair/
  lj-1-2/
    basis.png
    sfeer.png
    werelden/
      artistiek.png
      wetenschappelijk.png
```

Er worden geen lege bestanden, testsafbeeldingen of demonstratieve PNG-bestanden aangemaakt. De zes complete landscapeafbeeldingen in `backgrounds/Challenge-achtergronden/` blijven ongewijzigd.

## Toon- en laadgedrag

- Modulaire proef: alle aanwezige lagen worden op volgorde geladen.
- Ontbrekende of misgeconfigureerde wereldlaag: exacte complete fallback gebruiken.
- Geen afzonderlijke fallback die alleen een basis toont met ontbrekende werelddetails.
- Geen lege skyline of leeg landschap als een wereldlaag ontbreekt.
- SVG-, externe URL- en niet-lokale bronnen zijn niet toegestaan voor de toekomstige laagassets.
- Een 1920 × 1080-laag met afwijkende afmetingen wordt geweigerd of gemeld; het huidige complete fallbackontwerp blijft beschikbaar.

## Benodigd voor illustratie

Nog ontbreken transparante PNG-assets voor:

- Basislandschap voor Artistiek + Wetenschappelijk, leerjaar 3–6
- Artistieke laag voor leerjaar 3–6
- Wetenschappelijke laag met onderzoeksinstrumenten en sterrenwacht, leerjaar 3–6
- Sfeerlaag met nevel en licht, leerjaar 3–6

Na visuele goedkeuring kunnen in dezelfde vorm ook combinaties van twee tot vijf werelden worden samengesteld. Elke combinatie gebruikt dezelfde 1920 × 1080-canvas en dezelfde acht percentages; er hoeven geen aparte fasepads of losse achtgetallen te worden getekend.
