# Agora

Een zelfstandige vanilla JavaScript-website voor Agora, met optionele Power Pages-integratie.

## Zelfstandig lokaal gebruiken

Open `index.html` rechtstreeks in een browser. Er is geen Node.js-, Vite-, PowerShell- of internetverbinding nodig voor de demo-versie.

Voor een eenvoudige statische HTTP-voorproef zonder bouwstap:

```powershell
python -m http.server 4199 --bind 127.0.0.1
```

Open daarna `http://127.0.0.1:4199/`.

## GitHub Pages-publicatie

GitHub Pages publiceert rechtstreeks `index.html`, `styles.css`, `js/` en `backgrounds/`. Het publieke adres blijft `/LC_Agora_RoanK/` bij de repositorynaam `LC_Agora_RoanK`. De workflow wordt handmatig gestart via `workflow_dispatch`.

GitHub Pages wordt als expliciete demoversie gestart. Profielen, lokale agenda-, taken-, challenge- en berichtengegevens zijn fictief. Er worden geen schoolaccounts aangemeld en er worden geen echte persoonlijke gegevens naar Microsoft- of Copilot-services verstuurd. Dataverse, Power Pages-authenticatie, serverroutes en live Copilot zijn daarom niet beschikbaar op GitHub Pages totdat een goedgekeurde backend en veilige toegangscontrole zijn ingericht.

De workflow [.github/workflows/deploy-pages.yml](./.github/workflows/deploy-pages.yml) voert tests uit, bouwt de GitHub Pages-versie en kan naar GitHub Pages deployen. Voeg deze workflow pas samen na een gecontroleerde merge met `main` toe aan de uitgiftetak en configureer in GitHub de Pages-bron op **GitHub Actions**. De workflow doet zelf nog geen push of publicatie.

## Leerling-welkomstpagina

De overzichtspagina is opgebouwd als een rustige leerreis: check-in, volgende stap, hulp, wat eraan komt en inspiratie. Extra hulpkeuzes en verdiepende groei-, coach- en netwerkdetails zijn ingeklapt totdat de leerling ze opent. De bovenbalk blijft zichtbaar tijdens het scrollen. De focustimer opent onder het zandlopericoon; de leerling kiest een duur van 5 tot 180 minuten, in stappen van 5 minuten. Tijdens de sessie telt de timer af en groeit een zonnebloem mee met de voortgang. De zonnebloem zweeft tijdens het focussen boven de AI-assistent; na het behalen van het doel blijft de volgroeide bloem vijf minuten zichtbaar en kan eerder worden weggehaald door erop te klikken. De timer kan worden gepauzeerd of voortijdig gestopt. Bij het behalen van het doel volgt een felicitatie; elke volledige gefocuste minuut levert een focuspunt op, ook bij voortijdig stoppen. Het totaal staat bij Profiel en instellingen. Focusgegevens worden lokaal in de browser en per geselecteerd profiel opgeslagen; ze worden niet met coaches of Copilot gedeeld en synchroniseren niet tussen apparaten. Deadline-indicaties zijn schattingen op basis van open mijlpalen en ingestelde werkdagen, geen ureninschatting.

## Uploaden naar Power Pages

De site gebruikt Power Pages als SPA-code-site. De upload maakt een nieuwe, inactieve Power Pages-site aan; activeer en controleer die daarna in Power Pages.

Vereist:

- Een Power Pages-omgeving en beheerrechten.
- Power Platform CLI 1.44 of hoger, geïnstalleerd en aangemeld.
- Een Power Pages-siteversie die SPA-code-sites ondersteunt (9.7.4.x of hoger).
- JavaScript-bestandsuploads toegestaan in de Dataverse-omgeving.

Meld PAC CLI eerst aan bij het Power Platform-account dat toegang heeft tot de juiste omgeving:

```powershell
pac auth create --environment "https://<exacte-omgevings-URL>"
pac auth list
```

Vervang dit door de exacte **Environment URL** van jouw Dataverse-omgeving. Je vindt die in het [Power Platform-beheercentrum](https://admin.powerplatform.microsoft.com/): open **Environments**, selecteer de juiste omgeving en kopieer de URL uit de omgevingsgegevens. Gebruik niet zelfbedachte adressen op basis van de omgevings- of sitenaam en gebruik niet de publieke Power Pages-site-URL. De host kan bijvoorbeeld een regionale domeinnaam hebben. Rond de aanmelding af in het browservenster dat PAC CLI opent. Controleer met `pac auth list` dat het juiste profiel actief is.

Je kunt ook `pac auth create` zonder `--environment` uitvoeren en daarna in de aanmeldingsstroom de juiste omgeving kiezen.

Voer de eerste upload vanuit de projectmap uit:

```powershell
npm.cmd install
npm.cmd run build
pac pages upload-code-site --rootPath .
```

De build bundelt de hele website: `index.html`, `app.js` en `styles.css` komen samen in `dist/`. PAC CLI uploadt die build; je hoeft de bestanden niet afzonderlijk in Power Pages toe te voegen. De uploadinstellingen, waaronder de sitenaam, staan in `powerpages.config.json`.

Na de eerste upload activeer je de site via **Power Pages > Inactive sites**. Nieuwe Power Pages-sites zijn standaard privé. Als bezoekers een melding krijgen om toegang aan te vragen, moet een beheerder je toegang geven via **Power Pages > site bewerken > Security > Site visibility > Grant site access**. Voeg daar je schoolaccount toe en kies **Share**. Je kunt in dezelfde instellingen zien of de site privé of openbaar is; sites in een Developer-omgeving kunnen niet openbaar worden gemaakt. Zie ook Microsofts uitleg over [sitezichtbaarheid en toegang](https://learn.microsoft.com/en-us/power-pages/security/site-visibility).

Krijg je na het delen nog steeds een melding dat je toegang moet aanvragen?

1. Laat de beheerder in het Power Pages-beheer/de ontwerpstudio controleren of die de toegang heeft gedeeld voor precies de site die je opent, en of het exacte e-mailadres van je schoolaccount bij **Grant site access** staat.
2. Controleer in de browser dat je met datzelfde schoolaccount bent aangemeld. Test eventueel in een InPrivate- of incognitovenster en kies daar expliciet het schoolaccount.
3. Gebruik de site-URL die bij die site in Power Pages wordt getoond. Leid de URL niet af van de sitenaam; meerdere uploadpogingen kunnen meerdere site-records hebben opgeleverd.
4. Wacht enkele minuten na het delen en probeer opnieuw. Als het nog niet werkt, laat de beheerder de toegang voor het juiste account opnieuw delen en controleer dat site en omgeving actief zijn.

Voor latere wijzigingen aan de website:

1. Pas de bestanden aan in de projectmap, bijvoorbeeld `app.js`, `styles.css` of `index.html`.
2. Bouw opnieuw en upload vanuit dezelfde projectmap:

   ```powershell
   npm.cmd run build
   pac pages upload-code-site --rootPath .
   ```

3. Open de URL van je Power Pages-site opnieuw. Als je nog oude inhoud ziet, vernieuw de browser met `Ctrl+F5`.

Gebruik steeds dezelfde projectmap en hetzelfde aangemelde Power Platform-profiel. Verwijder de door PAC CLI aangemaakte `.powerpages-site`-map niet; die hoort bij de koppeling met de Power Pages-site. Als je meerdere sites ziet, controleer in Power Pages welke site bij de ingestelde sitenaam hoort voordat je opnieuw uploadt.

### Probleemoplossing: LCID `1.043`

PAC CLI 2.16.1 kan in sommige Nederlandstalige omgevingen de basis-taalcode `1043` verkeerd lezen als `1.043` en stoppen met:

```text
Could not parse the Dataverse organization base language LCID value '1.043'.
```

Een gemelde tijdelijke oplossing is de **persoonlijke notatie van de gebruiker waarmee PAC CLI is aangemeld** tijdelijk op Engels (Verenigde Staten), LCID 1033, te zetten. Dit is een gebruikersinstelling in Power Apps/Dynamics, niet de regionale instelling van Windows:

1. Open een modelgestuurde Power Apps- of Dynamics-app in dezelfde omgeving.
2. Open **Instellingen** (tandwiel) > **Persoonlijke instellingen** > **Indelingen/Formats**.
3. Kies bij **Huidige indeling/Current Format** voor **English (United States)** en sla op.
4. Meld PAC CLI zo nodig opnieuw aan en herhaal de build en upload.

Dit is een tijdelijke workaround voor een [bekende PAC CLI-melding](https://github.com/microsoft/powerplatform-build-tools/issues/1507), geen gegarandeerde oplossing voor alle uploadfouten. Controleer na de poging **Inactive sites**. Als de upload daarna fouten meldt over `powerpagecomponenttype`, laat een beheerder in het Power Platform-beheercentrum bij **Environment > Resources > Power Pages sites** de Power Pages Core-sitepakketten bijwerken en probeer pas daarna opnieuw. Blijf niet herhaald uploaden: een mislukte poging kan gedeeltelijke sitegegevens achterlaten.

## Gegevens en Dataverse

Dit is een frontend-prototype: agenda, taken, challenges en instellingen worden nog in `localStorage` van de browser opgeslagen. Ze worden dus niet met Dataverse gedeeld of per gebruiker op de server bewaard. Koppel de schermen pas aan echte leerlinggegevens nadat Dataverse-tabellen, Power Pages Web API-instellingen, webrollen en tabelmachtigingen zijn ingericht.

### Demo-profielen

Lokaal kan via het login-scherm worden gekozen uit 1 beheerder (`Berend Botje`), 4 coaches en 4 actieve leerlingprofielen. Jan Jansen en Lies Lensen zijn coach OB; Joosje Joppen en Dana de Vries zijn coach BB. De leerlingen zijn Joost Bakker (2 Mavo), Chelsey Jansen (3 Mavo), Dilaylah Smit (4 HAVO) en Destiny Visser (5 HAVO). Dana heeft aanvullend leerlinggegevens voor leerjaar 1 VWO. De profielkeuze bepaalt alleen een demo-identiteit, demo-rol en leesstijl; het is geen authenticatie en biedt geen beveiligde rechten. Instellingen en prototypegegevens worden per demo-profiel apart in de browser opgeslagen. Bij een echte Power Pages-publicatie wordt het demo-menu verborgen en wordt het schoolaccount via de Microsoft/Power Pages-identiteitsprovider gebruikt.

Bij het aanmaken of bewerken van een challenge kan een leerling fictieve medeleerlingen uit de bestaande demo-profielen kiezen. Hun namen en het aantal worden alleen bij de eigen lokale challenge opgeslagen: er wordt geen uitnodiging verstuurd en de challenge verschijnt niet bij de andere profielen. Een echte leerlingendatabase en veilige gedeelde challenges zijn nog niet gekoppeld. Eerder opgeslagen aantallen zonder namen blijven behouden zolang de namenlijst niet wordt gewijzigd.

## Schoolaccount en rollen

De code gebruikt de ingebouwde Power Pages-aanmelding en Microsoft Entra ID; er worden geen wachtwoorden of Microsoft-tokens in de SPA opgeslagen. Op `localhost` blijft de demo zonder aanmelden werken. Op de Power Pages-site krijgen niet-aangemelde bezoekers eerst een aanmeldknop. Na aanmelden haalt de app de rol op via een profielrecord dat door Power Pages tot het eigen contact moet zijn beperkt. Ontbrekende of onbekende rollen krijgen geen toegang tot de app. De Coach-invoer voor feedback wordt in de interface verborgen voor leerlingen, maar verbergen in JavaScript is **geen beveiligingsmaatregel**.

### Vereiste Power Pages-configuratie

Een beheerder moet dit eerst in dezelfde Power Pages-/Dataverse-omgeving instellen:

1. Configureer bij **Set up > Identity providers** een Microsoft Entra ID-provider die aan de schooltenant is gebonden. Test aanmelden en afmelden met een schoolaccount. De SPA kan de identiteitsprovider niet zelf aanmaken of tenant-instellingen wijzigen.
2. Zorg dat de Power Pages-site toegankelijk is voor de beoogde leerlingen en coaches. De zichtbaarheid/toegang van de site is iets anders dan de rechten op gegevens. Bespreek de juiste zichtbaarheid voor de school met de beheerder; privétoegang per persoon is niet praktisch voor een grote leerlingengroep.
3. Maak Power Pages-webrollen `Leerling`, `Coach` en `Beheerder` aan en wijs de juiste contactrecords eraan toe. Wijs rollen expliciet toe; bepaal ze niet op basis van een e-maildomein of invoer uit de browser.
4. Maak een Dataverse-tabel voor gebruikersprofielen met precies één record per contact. Voeg een Contact-lookup toe en een tekstkolom voor de rol. Vul die rolkolom uitsluitend met `Leerling`, `Coach` of `Beheerder`; geef gebruikers geen wijzigrechten op deze tabel.
5. Maak voor die profielentiteit een **alleen-lezen** tabelmachtiging met toegangstype **Contact**, gekoppeld aan de Contact-lookup. Koppel de machtiging aan de ingebouwde webrol voor aangemelde gebruikers. Controleer met twee testaccounts dat ieder account alleen het eigen profiel kan lezen. Maak geen globale tabelmachtiging voor alle profielen.
6. Schakel de Power Pages Web API alleen voor deze profielentiteit in. Stel `Webapi/<logische-tabelnaam>/enabled` in op `true` en beperk `Webapi/<logische-tabelnaam>/fields` tot de rolkolom en eventueel de noodzakelijke Contact-lookup.
7. Vul in [`powerpages-auth.config.js`](./powerpages-auth.config.js) de **Entity Set Name** van de profielentiteit in bij `profileEntitySet`, de **logische naam** van de rolkolom bij `roleColumn` en de **logische naam** van de Contact-lookup bij `contactColumn`. Dit zijn verschillende namen in Dataverse. Laat `studentRoleValue`, `coachRoleValue` en `adminRoleValue` overeenkomen met de tekst in de profielrecords. Bouw daarna opnieuw en upload de code-site.
8. Geef de leerling- en coachrollen afzonderlijke, minimaal noodzakelijke tabelmachtigingen voor de toekomstige leerling-/coachgegevens. Geef coaches alleen servertoegang tot de gegevens en bewerkingen die zij nodig hebben. Verifieer dit met echte leerling- en coachaccounts, ook door rechtstreeks de Web API te proberen; alleen testen van verborgen knoppen is onvoldoende.

Als het profiel ontbreekt, dubbel is, niet leesbaar is of een andere rol bevat, toont de app een fout en blijft de inhoud geblokkeerd. Controleer dan de contactkoppeling, Web API-instellingen, CSRF-tokenverwerking en tabelmachtiging; ken niet tijdelijk bredere rechten toe om de melding te omzeilen.

### Persoonlijke assistent en Copilot-koppeling

De website bevat een altijd beschikbare assistentknop. De assistent heet standaard **Sammie**; in het personaliseer-menu kun je de naam wijzigen en een dier-, mens- of robotavatar samenstellen met een hoofddeksel of bril. Op `localhost` geeft deze een **lokale demo met voorbeeldantwoorden**; dit is geen AI-model en verstuurt geen gegevens. De rol, avatar, antwoordstijl en persoonlijke voorkeuren komen uit de bestaande gebruikerssessie en instellingen. De personalisatie wordt in de browser opgeslagen; chatgeschiedenis blijft alleen in het actieve tabblad aanwezig. Het delen van interesses, kwaliteiten of ontwikkelpunten met Copilot staat standaard uit en vereist een aparte opt-in.

Een echte Copilot-agent is nog niet door deze wijziging aangemaakt of verbonden. Daarvoor moet een beheerder eerst een beveiligde same-origin backend/Power Pages serverroute inrichten die met de goedgekeurde Copilot Studio-agent of AI-service praat. Stel daarna in [`assistant.config.js`](./assistant.config.js) alleen het relatieve same-origin endpoint in, bijvoorbeeld `/api/assistant`. Er staat bewust geen API-sleutel of Direct Line-secret in de browsercode.

De backend moet voor **ieder verzoek** de ingelogde schoolidentiteit en Dataverse-/Power Pages-rol zelf valideren, en die geverifieerde rol gebruiken voor de rolgerichte systeeminstructies; vertrouw nooit op een door de browser meegestuurde rol. Gebruik de CSRF-token, bescherm de route tegen niet-aangemelde bezoekers en beperk gegevens en antwoorden. De frontend verstuurt alleen de vraag, een globaal schermonderdeel en antwoordvoorkeuren. Persoonlijke ontwikkelnotities worden uitsluitend meegestuurd wanneer de gebruiker de expliciete toestemmingsoptie aanzet. De backend moet antwoorden in JSON-formaat `{ "reply": "…", "mood": "calm" }` teruggeven; toegestane stemmingen zijn `calm`, `thinking`, `happy` en `celebrate`. Optioneel kan een visueel antwoord een afbeelding uit dezelfde beveiligde site bevatten: `{ "url": "/assistant-images/antwoord.png", "alt": "Beschrijving van de afbeelding" }`. Externe afbeeldings-URL's worden door de frontend afgewezen.

Omdat de beoogde gebruikers 11–18 jaar oud zijn, moet de school vóór live gebruik privacy, bewaartermijn, logging, AI-beleid, toestemming, leeftijdsgeschikte veiligheidsinstructies en eventuele menselijke escalatie afstemmen. Sla geen ontwikkelnotities of chattranscripten op zonder goedgekeurde grondslag en duidelijke bewaartermijn. Test daarnaast met afzonderlijke leerling-, coach- en beheerderaccounts dat de server alleen de bijbehorende toegestane functies en gegevens levert. Tot de backend is geconfigureerd, laat de Power Pages-interface de live chat bewust uitgeschakeld.

**Belangrijk:** agenda, taken, challenges en feedback zijn nog prototypefuncties en niet gekoppeld aan Dataverse. Berichten werken lokaal als demo; op Power Pages werken ze pas nadat de configuratie hieronder en de vereiste tabellen en machtigingen zijn ingericht. Gebruik de nog niet gekoppelde onderdelen niet voor echte of vertrouwelijke leerlinggegevens. Ook moet de coachfeedback-invoer na koppeling aan Dataverse door webrollen en tabelmachtigingen worden beschermd; de huidige browsercontrole alleen is niet voldoende.

### Berichten met schoolaccounts

De berichtenmodule gebruikt de al aangemelde Power Pages-contactpersoon als afzender. De app haalt geen schoolwachtwoorden op en gebruikt geen e-mailadres als identiteit. Een directory met toegestane contactpersonen levert alleen namen en rollen voor de ontvangerkeuze. Directe gesprekken en ad-hoc groepschats worden in Dataverse opgeslagen; berichten zijn alleen leesbaar binnen gesprekken waaraan het contact deelneemt. Op `localhost` blijft een afgeschermde demo met voorbeeldaccounts beschikbaar.

Voor live gebruik moet een beheerder eerst deze Dataverse-structuur en beveiliging inrichten:

1. Maak tabellen voor **Gesprek**, **Gespreksdeelnemer**, **Bericht** en **Berichtendirectory**. Leg de kolommen aan:
   - Gesprek: naam, type (`direct`, `group` of `class`) en maker (Contact-lookup).
   - Gespreksdeelnemer: gesprek (lookup), contact (lookup) en uitgenodigd door (Contact-lookup).
   - Bericht: gesprek (lookup), afzender (Contact-lookup), tekst en aanmaaktijd.
   - Berichtendirectory: contact (lookup), weergavenaam en rol. Neem hier alleen accounts op die voor Agora-berichten vindbaar mogen zijn; voeg geen e-mailadressen toe.
2. Vul in [`powerpages-messaging.config.js`](./powerpages-messaging.config.js) de Entity Set Names, primaire ID-kolommen, logische kolomnamen en lookup-navigatie-eigenschappen in. Gebruik de waarden uit de Dataverse-metadata; de naam van een lookupkolom en de naam van de bijbehorende navigatie-eigenschap kunnen verschillen. `contacts` is de standaard Entity Set Name voor Contact.
3. Schakel de Power Pages Web API alleen in voor deze vier tabellen. Maak per tabel `Webapi/<logische-tabelnaam>/enabled=true` en beperk `Webapi/<logische-tabelnaam>/fields` tot de benodigde ID-, tekst-, rol- en lookupkolommen. Neem geen geheimen of tokens op in de JavaScript-configuratie.
4. Richt tabelmachtigingen in voordat je de module activeert:
   - Berichtendirectory: alleen-lezen voor aangemelde gebruikers, gevuld met uitsluitend toegestane Agora-contacten en minimale profielvelden.
   - Gesprek: lezen op basis van een deelnamerecord; aanmaken gekoppeld aan de eigen maker-contactpersoon. Beperk verwijderen tot de maker voor het opruimen van een mislukte groepsaanmaak.
   - Gespreksdeelnemer: deelnemers mogen hun eigen deelname zien en deelnemers van gesprekken zien waartoe zij toegang hebben. Aanmaken moet via de eigen `uitgenodigd door`-contactrelatie worden afgedwongen; verwijderen alleen waar nodig voor opruimen door de uitnodiger.
   - Bericht: lezen via het gesprek/de deelname; aanmaken alleen als de afzender de huidige Contact is én het contact deelnemer is van het gesprek. Geef geen algemene lees-, wijzig- of verwijdermachtiging op alle gesprekken of berichten.
5. Maak klasgesprekken niet vanuit de browser. Laat een vertrouwde Dataverse-automatisering (bijvoorbeeld een beheerder-flow bij roosterwijzigingen) één gesprek van type `class` per klas maken en de actuele klasleden als deelnemers synchroniseren. Leerlingen en coaches zien dan alleen de klasgroepen waarvoor zij een deelname hebben.
6. Stel met aparte leerling- en coachaccounts vast dat een leerling geen gesprekken of berichten van niet-deelnemers kan ophalen, een deelnemer wel kan lezen/versturen, de directory geen niet-goedgekeurde contactpersonen bevat en een klaswisseling de groepsdeelnames bijwerkt. Pas daarna de configuratie toe op de live site.

De browser controleert welke contacten een gebruiker kiest, maar is zelf geen beveiligingsgrens. De tabelmachtigingen moeten daarom ook directe Web API-aanroepen en gewijzigde clientrequests veilig afwijzen. De app toont een duidelijke configuratiemelding zolang de messaging-tabellen nog niet zijn ingesteld.

De oude Node-testbestanden staan nog in de repository, maar na de overgang naar zelfstandige klassieke scripts moeten hun imports aan de nieuwe `js/`-structuur worden aangepast voordat zij opnieuw als geautomatiseerde suite kunnen draaien. De primaire actuele verificatie is een directe browsercontrole van `index.html` en de statische HTTP-versie.
