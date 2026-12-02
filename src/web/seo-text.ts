import { locales, type Locale } from '../model/locales.js';
import type { Screen } from './strings.js';

type Metadata = readonly [title: string, description: string];
type LocalizedMetadata = readonly [
  Metadata, Metadata, Metadata, Metadata, Metadata,
  Metadata, Metadata, Metadata, Metadata, Metadata,
];

const pages = {
  '': [
    ['Color Palette Generator and Design Tools', 'Create color palettes, explore color combinations, extract colors from images, and check contrast with Color Kitchen’s free browser tools.'],
    ['Générateur de palettes et outils de création', 'Créez des palettes, explorez des associations de couleurs, extrayez les couleurs de vos images et vérifiez le contraste gratuitement.'],
    ['Generador de paletas y herramientas de diseño', 'Crea paletas, explora combinaciones de colores, extrae tonos de imágenes y comprueba el contraste con herramientas gratuitas.'],
    ['Gerador de paletas e ferramentas de design', 'Crie paletas, explore combinações, extraia cores de imagens e verifique o contraste com ferramentas gratuitas no navegador.'],
    ['Farbpaletten-Generator und Designwerkzeuge', 'Erstellen Sie Farbpaletten, entdecken Sie Farbkombinationen, extrahieren Sie Bildfarben und prüfen Sie Kontraste kostenlos im Browser.'],
    ['Generatore di palette colori e strumenti di design', 'Crea palette di colori, esplora combinazioni cromatiche, estrai colori dalle immagini e verifica il contrasto con gli strumenti gratuiti di Color Kitchen.'],
    ['Färgpalettgenerator och designverktyg', 'Skapa färgpaletter, utforska färgkombinationer, extrahera färger från bilder och kontrollera kontrast med Color Kitchens kostnadsfria webbverktyg.'],
    ['Generator palet kolorów i narzędzia do projektowania', 'Twórz palety kolorów, odkrywaj zestawy barw, wydobywaj kolory ze zdjęć i sprawdzaj kontrast dzięki bezpłatnym narzędziom Color Kitchen w przeglądarce.'],
    ['Renk Paleti Oluşturucu ve Tasarım Araçları', 'Color Kitchen’ın ücretsiz tarayıcı araçlarıyla renk paletleri oluşturun, renk kombinasyonlarını keşfedin, görsellerden renk çıkarın ve kontrastı kontrol edin.'],
    ['مولد لوحات الألوان وأدوات التصميم', 'أنشئ لوحات ألوان، واستكشف تناسق الألوان، واستخرج الألوان من الصور، وافحص التباين باستخدام أدوات Color Kitchen المجانية في المتصفح.'],
  ],
  'palette-studio': [
    ['Color Palette Generator', 'Generate a color palette, lock your favorite swatches, assign design roles, and export your colors for your next project.'],
    ['Générateur de palettes de couleurs', 'Générez une palette, verrouillez vos couleurs préférées, attribuez des rôles et exportez les couleurs de votre projet.'],
    ['Generador de paletas de colores', 'Genera una paleta, bloquea tus colores favoritos, asigna roles de diseño y exporta los colores de tu proyecto.'],
    ['Gerador de paletas de cores', 'Gere uma paleta, fixe as suas cores preferidas, atribua funções de design e exporte as cores do seu projeto.'],
    ['Farbpaletten-Generator', 'Erzeugen Sie eine Farbpalette, fixieren Sie Lieblingsfarben, weisen Sie Farbrollen zu und exportieren Sie die Palette.'],
    ['Generatore di palette di colori', 'Genera una palette di colori, blocca i campioni preferiti, assegna ruoli di design ed esporta i colori per il tuo prossimo progetto.'],
    ['Färgpalettgenerator', 'Generera en färgpalett, lås dina favoritfärger, tilldela designroller och exportera dina färger till nästa projekt.'],
    ['Generator palet kolorów', 'Wygeneruj paletę kolorów, zablokuj ulubione próbki, przypisz role projektowe i wyeksportuj barwy do kolejnego projektu.'],
    ['Renk Paleti Oluşturucu', 'Bir renk paleti oluşturun, sevdiğiniz örnekleri kilitleyin, tasarım rolleri atayın ve renklerinizi projeniz için dışa aktarın.'],
    ['مولد لوحات الألوان', 'أنشئ لوحة ألوان، وثبّت عيناتك المفضلة، وعيّن أدوار التصميم، وصدّر ألوانك لمشروعك القادم.'],
  ],
  palettes: [
    ['Color Palettes and Color Combinations', 'Browse curated color palettes by mood, hue, and color count. Open a palette to copy its color codes or edit it in Palette Studio.'],
    ['Palettes et associations de couleurs', 'Parcourez des palettes par ambiance, teinte ou nombre de couleurs. Ouvrez une palette pour copier ses codes ou la modifier.'],
    ['Paletas y combinaciones de colores', 'Explora paletas por ambiente, tono o número de colores. Abre una paleta para copiar sus códigos o editarla.'],
    ['Paletas e combinações de cores', 'Explore paletas por ambiente, tom ou número de cores. Abra uma paleta para copiar os códigos ou editá-la no estúdio.'],
    ['Farbpaletten und Farbkombinationen', 'Entdecken Sie Farbpaletten nach Stimmung, Farbton oder Anzahl der Farben. Öffnen Sie eine Palette zum Kopieren oder Bearbeiten.'],
    ['Palette e combinazioni di colori', 'Sfoglia palette curate per stile, tonalità e numero di colori. Apri una palette per copiare i codici colore o modificarla nello studio.'],
    ['Färgpaletter och färgkombinationer', 'Bläddra bland utvalda färgpaletter efter stämning, nyans och antal färger. Öppna en palett för att kopiera färgkoder eller redigera den i studion.'],
    ['Palety i zestawienia kolorów', 'Przeglądaj wybrane palety według nastroju, odcienia i liczby kolorów. Otwórz paletę, aby skopiować kody lub edytować ją w studiu.'],
    ['Renk Paletleri ve Renk Kombinasyonları', 'Seçkin renk paletlerine ruh hâli, ton ve renk sayısına göre göz atın. Renk kodlarını kopyalamak veya düzenlemek için bir palet açın.'],
    ['لوحات وتناسق الألوان', 'تصفح لوحات الألوان المختارة حسب الطابع واللون وعدد الألوان. افتح أي لوحة لنسخ رموزها أو تعديلها في استوديو الألوان.'],
  ],
  colors: [
    ['Hexadecimal Color Codes and Named Colors', 'Browse named colors and colours by family, inspect hexadecimal (HEX) and RGB codes and CSS keywords, or search by hex code like 00FF00.'],
    ['Codes couleur hexadécimaux et noms de couleurs', 'Parcourez les noms de couleurs par famille, consultez chaque code couleur hexadécimal (HEX), RGB et mot-clé CSS ou cherchez par code HEX.'],
    ['Color hexadecimal, códigos HEX y nombres de colores', 'Explora nombres de colores por familia, consulta cada código de color hexadecimal (HEX), RGB y palabra clave CSS o busca por código HEX.'],
    ['Cores hexadecimais, códigos HEX e nomes de cores', 'Explore nomes de cores por família, consulte cada código de cor hexadecimal (HEX), RGB e palavra-chave CSS ou pesquise por código HEX.'],
    ['Hexadezimale Farbcodes und Farbnamen', 'Entdecken Sie Farbnamen nach Familie, finden Sie jeden hexadezimalen Farbcode (HEX), RGB-Wert und CSS-Namen oder suchen Sie per HEX-Code.'],
    ['Codici colore esadecimali e nomi dei colori', 'Sfoglia i nomi dei colori per famiglia, trova il codice colore esadecimale (HEX), RGB e la parola chiave CSS o cerca per codice HEX.'],
    ['Hexadecimala färgkoder och färgnamn', 'Bläddra bland färgnamn efter familj, hitta varje hexadecimal färgkod (HEX), RGB-värde och CSS-nyckelord eller sök med en HEX-kod.'],
    ['Szesnastkowe kody kolorów (HEX) i nazwy kolorów', 'Przeglądaj nazwy kolorów według rodzin, sprawdź szesnastkowy kod koloru (HEX), RGB i nazwę CSS lub wyszukaj najbliższy kolor po kodzie HEX.'],
    ['Onaltılık (HEX) Renk Kodları ve Renk İsimleri', 'Renk isimlerine aileye göre göz atın, her tonun onaltılık (HEX) renk kodunu, RGB değerini ve CSS adını bulun veya HEX koduyla arayın.'],
    ['رموز الألوان السداسية العشرية (HEX) وأسماء الألوان', 'تصفح أسماء الألوان حسب العائلة، واعثر على رمز اللون السداسي العشري (HEX) وقيمة RGB واسم CSS لكل درجة أو ابحث برمز HEX.'],
  ],
  gradients: [
    ['CSS and HTML Gradient Gallery', 'Explore linear, radial, and conic CSS and HTML gradients. View the hexadecimal color stops, copy ready-to-use CSS, or open a gradient in the generator.'],
    ['Galerie de dégradés CSS et HTML', 'Explorez des dégradés CSS et HTML linéaires, radiaux et coniques. Consultez les étapes de couleur, copiez le CSS ou ouvrez un dégradé dans le générateur.'],
    ['Galería de degradados CSS y HTML', 'Explora degradados HTML y CSS lineales, radiales y cónicos. Consulta sus paradas de color, copia el CSS o abre un degradado en el generador.'],
    ['Galeria de degradês CSS e HTML', 'Explore degradês HTML e CSS lineares, radiais e cónicos. Consulte as paragens de cor, copie o CSS ou abra um degradê no gerador.'],
    ['Galerie für CSS- und HTML-Farbverläufe', 'Entdecken Sie lineare, radiale und konische CSS- und HTML-Farbverläufe. Sehen Sie Farbstopps an, kopieren Sie CSS oder öffnen Sie einen Verlauf im Generator.'],
    ['Galleria di sfumature CSS e HTML', 'Esplora sfumature HTML e CSS lineari, radiali e coniche. Visualizza i punti colore, copia il CSS o apri una sfumatura nel generatore.'],
    ['Galleri med CSS- och HTML-gradienter', 'Utforska linjära, radiella och koniska CSS- och HTML-gradienter. Visa färgstopp, kopiera CSS eller öppna en gradient i generatorn.'],
    ['Galeria gradientów CSS i HTML', 'Odkrywaj liniowe, radialne i stożkowe gradienty HTML i CSS. Sprawdź punkty koloru, skopiuj CSS lub otwórz gradient w generatorze.'],
    ['CSS ve HTML Gradyan Galerisi', 'Doğrusal, radyal ve konik HTML ve CSS gradyanlarını keşfedin. Renk duraklarını inceleyin, CSS kodunu kopyalayın veya bir gradyanı oluşturucuda açın.'],
    ['معرض تدرجات CSS وHTML', 'استكشف تدرجات HTML وCSS الخطية والشعاعية والمخروطية. اعرض نقاط اللون، أو انسخ شيفرة CSS، أو افتح أي تدرج في المولد.'],
  ],
  fonts: [
    ['Free Fonts and Typeface Previews', 'Preview downloadable open-license fonts with your own text. Filter by style, weight, or script and find the license for each family.'],
    ['Polices libres avec aperçu', 'Essayez des polices libres avec votre propre texte. Filtrez par style, graisse ou système d’écriture et consultez chaque licence.'],
    ['Fuentes libres con vista previa', 'Prueba fuentes con licencia abierta y tu propio texto. Filtra por estilo, grosor o sistema de escritura y consulta cada licencia.'],
    ['Fontes livres com pré-visualização', 'Experimente fontes com licença aberta usando o seu texto. Filtre por estilo, peso ou sistema de escrita e consulte cada licença.'],
    ['Kostenlose Schriften mit Vorschau', 'Testen Sie frei lizenzierte Schriften mit eigenem Text. Filtern Sie nach Stil, Stärke oder Schriftsystem und lesen Sie die jeweilige Lizenz.'],
    ['Font gratuiti e anteprima dei caratteri', 'Visualizza in anteprima font open-source scaricabili con il tuo testo. Filtra per stile, peso o sistema di scrittura e consulta la licenza.'],
    ['Gratis typsnitt och förhandsvisning', 'Förhandsgranska nedladdningsbara typsnitt med öppen licens och egen text. Filtrera efter stil, vikt eller skriftsystem och läs licensen.'],
    ['Darmowe fonty i podgląd krojów pisma', 'Testuj otwarte fonty do pobrania na własnym tekście. Filtruj według stylu, grubości lub alfabetu i sprawdź licencję każdej rodziny.'],
    ['Ücretsiz Yazı Tipleri ve Önizleme', 'Açık lisanslı indirilebilir yazı tiplerini kendi metninizle önizleyin. Stil, kalınlık veya yazı sistemine göre filtreleyin ve lisansları inceleyin.'],
    ['خطوط مجانية ومعاينة الخطوط', 'عاين الخطوط المجانية القابلة للتنزيل بنصك الخاص. صفِّ حسب النمط أو الوزن أو نظام الكتابة واطلع على ترخيص كل خط.'],
  ],
  contrast: [
    ['WCAG Color Contrast Checker', 'Check foreground and background colors against WCAG AA and AAA thresholds for normal and large text. Preview a suggested color adjustment.'],
    ['Vérificateur de contraste WCAG', 'Vérifiez le contraste du texte normal ou grand selon les seuils WCAG AA et AAA, puis prévisualisez une correction de couleur.'],
    ['Comprobador de contraste WCAG', 'Comprueba el contraste de texto normal o grande según los niveles WCAG AA y AAA y previsualiza una corrección de color.'],
    ['Verificador de contraste WCAG', 'Verifique o contraste de texto normal ou grande pelos critérios WCAG AA e AAA e pré-visualize uma correção de cor.'],
    ['WCAG-Farbkontrast prüfen', 'Prüfen Sie Vorder- und Hintergrundfarben nach WCAG AA und AAA für normalen und großen Text und testen Sie einen Korrekturvorschlag.'],
    ['Verifica contrasto colori WCAG', 'Controlla i colori di testo e sfondo rispetto alle soglie WCAG AA e AAA per testo normale e grande e visualizza una correzione suggerita.'],
    ['WCAG-färgkontrastkontroll', 'Kontrollera förgrunds- och bakgrundsfärger mot WCAG AA och AAA för normal och stor text. Förhandsgranska ett föreslaget färgjusteringsförslag.'],
    ['Tester kontrastu kolorów WCAG', 'Sprawdź kontrast tekstu i tła pod kątem poziomów WCAG AA i AAA dla tekstu zwykłego i dużego oraz podejrzyj proponowaną korektę.'],
    ['WCAG Renk Kontrastı Kontrol Aracı', 'Normal ve büyük metinler için ön plan ve arka plan renklerini WCAG AA ve AAA eşiklerine göre kontrol edin ve önerilen düzeltmeyi önizleyin.'],
    ['أداة فحص تباين الألوان WCAG', 'تحقق من تباين لون النص والخلفية وفق معايير WCAG AA وAAA للنصوص العادية والكبيرة، وعاين التعديل اللوني المقترح.'],
  ],
  'color-inspector': [
    ['Hexadecimal Color Converter and Inspector', 'Preview any color or colour and convert between hexadecimal (HEX), RGB, HSL, OKLCH, and Display P3. Find the nearest named color and inspect its channels.'],
    ['Inspecteur et convertisseur de couleur hexadécimale', 'Prévisualisez une couleur, convertissez-la entre code hexadécimal (HEX), RGB, HSL, OKLCH et Display P3 et trouvez la couleur nommée la plus proche.'],
    ['Conversor e inspector de color hexadecimal', 'Previsualiza cualquier tono, convierte entre color hexadecimal (HEX), RGB, HSL, OKLCH y Display P3 y encuentra el color con nombre más cercano.'],
    ['Conversor e inspetor de cor hexadecimal', 'Pré-visualize qualquer tom, converta entre cor hexadecimal (HEX), RGB, HSL, OKLCH e Display P3 e encontre a cor com nome mais próxima.'],
    ['Hexadezimal-Farbcode analysieren und umrechnen', 'Zeigen Sie Farben in der Vorschau, rechnen Sie hexadezimale Farbcodes (HEX), RGB, HSL, OKLCH und Display P3 um und finden Sie ähnliche Farbnamen.'],
    ['Ispettore e convertitore di colore esadecimale', 'Visualizza un colore in anteprima, convertilo tra codice esadecimale (HEX), RGB, HSL, OKLCH e Display P3 e trova il colore con nome più vicino.'],
    ['Hexadecimal färgkodsinspektör och konverterare', 'Förhandsgranska en färg och konvertera mellan hexadecimal färgkod (HEX), RGB, HSL, OKLCH och Display P3. Hitta närmaste namngivna färg.'],
    ['Inspektor i konwerter kolorów szesnastkowych (HEX)', 'Podejrzyj kolor i przelicz go między kodem szesnastkowym (HEX), RGB, HSL, OKLCH i Display P3. Znajdź najbliższy nazwany kolor.'],
    ['Onaltılık (HEX) Renk Kodu İnceleyici ve Dönüştürücü', 'Bir rengi önizleyin ve onaltılık (HEX), RGB, HSL, OKLCH ile Display P3 arasında dönüştürün. En yakın isimli rengi bulun ve kanallarını inceleyin.'],
    ['محول وفاحص رموز الألوان السداسية العشرية', 'عاين أي لون وحوّله بين الرمز السداسي العشري (HEX) وRGB وHSL وOKLCH وDisplay P3. اعثر على أقرب لون مسمّى وافحص قنواته الرقمية.'],
  ],
  'image-to-palette': [
    ['Color Palette from an Image', 'Extract a color palette from a photo. Crop the image, sample individual colors, and open the result in Palette Studio.'],
    ['Palette de couleurs depuis une image', 'Extrayez une palette depuis une photo. Recadrez l’image, prélevez des couleurs et ouvrez le résultat dans l’atelier.'],
    ['Paleta de colores a partir de una imagen', 'Extrae una paleta de una foto. Recorta la imagen, toma muestras y abre el resultado en el estudio de paletas.'],
    ['Paleta de cores a partir de uma imagem', 'Extraia uma paleta de uma fotografia. Recorte a imagem, recolha amostras e abra o resultado no estúdio.'],
    ['Farbpalette aus einem Bild erstellen', 'Extrahieren Sie eine Palette aus einem Foto. Schneiden Sie das Bild zu, wählen Sie einzelne Farben aus und bearbeiten Sie das Ergebnis.'],
    ['Palette di colori da un’immagine', 'Estrai una palette di colori da una foto. Ritaglia l’immagine, campiona singoli colori e apri il risultato nello studio palette.'],
    ['Färgpalett från en bild', 'Extrahera en färgpalett från ett foto. Beskär bilden, mät enskilda färger och öppna resultatet i Palettstudion.'],
    ['Paleta kolorów z obrazu', 'Wydobądź paletę kolorów ze zdjęcia. Przytnij obraz, pobierz pojedyncze próbki i otwórz wynik w Studiu palet.'],
    ['Görselden Renk Paleti Oluşturma', 'Bir fotoğraftan renk paleti çıkarın. Görseli kırpın, tek tek renk örnekleyin ve sonucu Palet Stüdyosu’nda açın.'],
    ['استخراج لوحة ألوان من صورة', 'استخرج لوحة ألوان من أي صورة. قصّ الصورة، والتقط ألوانًا فردية، وافتح النتيجة مباشرة في استوديو الألوان.'],
  ],
  'design-preview': [
    ['Color Palette Design Preview', 'See your palette on landing pages, dashboards, editorial layouts, and shop cards. Preview light and dark themes and inspect text contrast.'],
    ['Aperçu de palettes en situation', 'Testez votre palette sur des pages d’accueil, tableaux de bord, articles et fiches produit, en mode clair ou sombre.'],
    ['Vista previa de paletas en diseños', 'Prueba tu paleta en páginas de inicio, paneles, diseños editoriales y fichas de producto con temas claros y oscuros.'],
    ['Pré-visualização de paletas em designs', 'Teste a sua paleta em páginas iniciais, painéis, modelos editoriais e cartões de produto com temas claros e escuros.'],
    ['Designvorschau für Farbpaletten', 'Testen Sie Ihre Palette auf Startseiten, in Dashboards, Artikeln und Produktkarten in heller und dunkler Darstellung.'],
    ['Anteprima di design per palette colori', 'Visualizza la tua palette su landing page, dashboard, layout editoriali e schede prodotto con temi chiari e scuri e controllo del contrasto.'],
    ['Designförhandsvisning av färgpaletter', 'Se din palett på landningssidor, instrumentpaneler, redaktionella layouter och produktkort i ljust och mörkt tema med kontrastkontroll.'],
    ['Podgląd palety kolorów w projektach', 'Zobacz swoją paletę na stronach docelowych, w panelach, układach redakcyjnych i kartach produktów w jasnym oraz ciemnym motywie.'],
    ['Renk Paleti Tasarım Önizleme', 'Paletinizi açılış sayfalarında, panolarda, editoryal düzenlerde ve ürün kartlarında görün. Açık ve koyu temaları deneyip metin kontrastını inceleyin.'],
    ['معاينة لوحة الألوان في التصميم', 'شاهد لوحة ألوانك على صفحات الهبوط ولوحات المعلومات والتصاميم التحريرية وبطاقات المنتجات بالوضعين الفاتح والداكن.'],
  ],
  'gradient-studio': [
    ['CSS Gradient Generator for HTML and Web', 'Free CSS gradient generator for HTML and web design. Create linear, radial, and conic gradients, adjust color stops, and copy CSS code.'],
    ['Générateur de dégradés CSS et HTML', 'Créez des dégradés CSS et HTML linéaires, radiaux et coniques. Réglez les couleurs et leur interpolation, puis copiez le code CSS ou exportez un aperçu.'],
    ['Generador de degradados CSS y HTML', 'Crea degradados HTML y CSS lineales, radiales y cónicos. Ajusta las paradas de color y la interpolación, copia el código CSS o exporta una vista previa.'],
    ['Gerador de degradês CSS e HTML', 'Crie degradês HTML e CSS lineares, radiais e cónicos. Ajuste as paragens de cor e a interpolação, copie o código CSS ou exporte uma pré-visualização.'],
    ['CSS- und HTML-Farbverlauf-Generator', 'Erstellen Sie lineare, radiale und konische CSS- und HTML-Farbverläufe. Bearbeiten Sie Farbstopps und Interpolation und kopieren Sie das CSS.'],
    ['Generatore di sfumature CSS e HTML', 'Crea sfumature HTML e CSS lineari, radiali e coniche. Regola punti colore e interpolazione, quindi copia il codice CSS o esporta un’anteprima.'],
    ['CSS- och HTML-gradientgenerator', 'Skapa linjära, radiella och koniska CSS- och HTML-gradienter. Justera färgstopp och interpolering, kopiera CSS-kod eller exportera en förhandsvisning.'],
    ['Generator gradientów CSS i HTML', 'Twórz liniowe, radialne i stożkowe gradienty HTML i CSS. Dostosuj punkty koloru i interpolację, a następnie skopiuj kod CSS lub wyeksportuj podgląd.'],
    ['CSS ve HTML Gradyan Oluşturucu', 'Doğrusal, radyal ve konik HTML ve CSS gradyanları oluşturun. Renk duraklarını ve enterpolasyonu ayarlayın, CSS kodunu kopyalayın veya önizleme dışa aktarın.'],
    ['مولد تدرجات CSS وHTML', 'أنشئ تدرجات HTML وCSS خطية وشعاعية ومخروطية. اضبط نقاط اللون والاستيفاء اللوني، ثم انسخ شيفرة CSS أو صدّر معاينة.'],
  ],
  'gradient-steps': [
    ['Gradient to Color Palette', 'Sample a gradient into discrete color steps. Adjust the number of samples and open the resulting palette for editing.'],
    ['Du dégradé à la palette de couleurs', 'Échantillonnez un dégradé en couleurs distinctes. Ajustez le nombre d’étapes et ouvrez la palette obtenue pour la modifier.'],
    ['Convierte un degradado en paleta', 'Toma muestras de un degradado en pasos separados. Ajusta su número y abre la paleta resultante para editarla.'],
    ['Converter um degradê em paleta', 'Retire amostras de um degradê em etapas distintas. Ajuste a quantidade e abra a paleta resultante para edição.'],
    ['Farbverlauf in eine Palette umwandeln', 'Wählen Sie einzelne Farbstufen aus einem Verlauf. Passen Sie die Anzahl an und öffnen Sie die Palette zur Bearbeitung.'],
    ['Da sfumatura a palette di colori', 'Campiona una sfumatura in passaggi colore distinti. Regola il numero di campioni e apri la palette ottenuta per modificarla.'],
    ['Gradient till färgpalett', 'Dela upp en gradient i tydliga färgsteg. Justera antalet prover och öppna den färdiga paletten för redigering.'],
    ['Gradient jako paleta kolorów', 'Podziel gradient na równe kroki kolorystyczne. Zmień liczbę próbek i otwórz uzyskaną paletę do dalszej edycji.'],
    ['Gradyandan Renk Paletine', 'Bir gradyanı ayrı renk adımlarına bölün. Örnek sayısını ayarlayın ve oluşan paleti düzenlemek için açın.'],
    ['تحويل التدرج إلى لوحة ألوان', 'قسّم أي تدرج إلى درجات لونية منفصلة. اضبط عدد العينات وافتح اللوحة الناتجة لتعديلها.'],
  ],
  moodboard: [
    ['Moodboard Maker', 'Arrange images, swatches, and text on a moodboard. Try backgrounds and layouts, then export a visual reference for your project.'],
    ['Créateur de planches d’inspiration', 'Agencez des images, des couleurs et du texte. Essayez des fonds et des compositions avant d’exporter votre planche.'],
    ['Creador de tableros de inspiración', 'Combina imágenes, colores y texto. Prueba fondos y composiciones y exporta una referencia visual para tu proyecto.'],
    ['Criador de painéis de inspiração', 'Combine imagens, amostras de cores e texto. Experimente fundos e composições e exporte uma referência visual.'],
    ['Moodboard erstellen', 'Ordnen Sie Bilder, Farbmuster und Text an. Probieren Sie Hintergründe und Layouts aus und exportieren Sie Ihr Moodboard.'],
    ['Creatore di moodboard', 'Disponi immagini, campioni colore e testo su una moodboard. Prova sfondi e layout ed esporta un riferimento visivo per il tuo progetto.'],
    ['Moodboard-skapare', 'Ordna bilder, färgprover och text på en moodboard. Testa bakgrunder och layouter och exportera en visuell referens för ditt projekt.'],
    ['Kreator moodboardów', 'Układaj zdjęcia, próbki kolorów i tekst na moodboardzie. Wypróbuj różne tła i układy, a potem wyeksportuj planszę inspiracji.'],
    ['Moodboard Oluşturucu', 'Görselleri, renk örneklerini ve metni bir moodboard üzerinde düzenleyin. Arka planları ve düzenleri deneyip projeniz için görsel referans dışa aktarın.'],
    ['صانع لوحات الإلهام', 'رتّب الصور وعينات الألوان والنصوص في لوحة إلهام. جرّب الخلفيات والتنسيقات المختلفة ثم صدّر مرجعًا بصريًا لمشروعك.'],
  ],
  tailwind: [
    ['Tailwind CSS Colors and Palette Generator', 'Browse Tailwind v3 and v4 color families, preview utility classes, and generate a custom 11-shade scale for your theme.'],
    ['Couleurs Tailwind CSS et générateur de palettes', 'Parcourez les couleurs de Tailwind v3 et v4, testez les classes utilitaires et générez une gamme de 11 nuances pour votre thème.'],
    ['Colores Tailwind CSS y generador de paletas', 'Explora las familias de Tailwind v3 y v4, prueba clases de utilidad y genera una escala de 11 tonos para tu tema.'],
    ['Cores Tailwind CSS e gerador de paletas', 'Explore as famílias de Tailwind v3 e v4, teste classes utilitárias e gere uma escala de 11 tons para o seu tema.'],
    ['Tailwind-CSS-Farben und Palettengenerator', 'Entdecken Sie die Farben von Tailwind v3 und v4, testen Sie Hilfsklassen und erstellen Sie eine eigene Skala mit 11 Abstufungen.'],
    ['Colori Tailwind CSS e generatore di palette', 'Sfoglia le famiglie di colori Tailwind v3 e v4, visualizza le classi utility e genera una scala personalizzata di 11 tonalità per il tuo tema.'],
    ['Tailwind CSS-färger och palettgenerator', 'Bläddra bland färgfamiljerna i Tailwind v3 och v4, förhandsgranska utility-klasser och generera en egen 11-stegsskala för ditt tema.'],
    ['Kolory Tailwind CSS i generator palet', 'Przeglądaj rodziny kolorów Tailwind v3 i v4, sprawdzaj klasy użytkowe i generuj własną 11-stopniową skalę odcieni dla swojego motywu.'],
    ['Tailwind CSS Renkleri ve Palet Oluşturucu', 'Tailwind v3 ve v4 renk ailelerine göz atın, yardımcı sınıfları önizleyin ve temanız için özel 11 tonlu bir renk ölçeği oluşturun.'],
    ['ألوان Tailwind CSS ومولد التدرجات', 'تصفح عائلات ألوان Tailwind v3 وv4، وعاين الفئات المساعدة، وأنشئ مقياسًا مخصصًا من 11 درجة لثيمك.'],
  ],
  'type-playground': [
    ['Typography Playground and Font Tester', 'Test fonts with your own text, adjust size, weight, spacing, and color, then export a sample or CSS.'],
    ['Atelier typographique et testeur de polices', 'Essayez des polices avec votre texte, réglez la taille, la graisse, l’espacement et la couleur, puis exportez un exemple ou le CSS.'],
    ['Laboratorio tipográfico y probador de fuentes', 'Prueba fuentes con tu texto, ajusta tamaño, grosor, espaciado y color y exporta una muestra o el CSS.'],
    ['Oficina tipográfica e testador de fontes', 'Teste fontes com o seu texto, ajuste tamanho, peso, espaçamento e cor e exporte uma amostra ou o CSS.'],
    ['Typografie-Werkstatt und Schrifttest', 'Testen Sie Schriften mit eigenem Text, passen Sie Größe, Stärke, Abstände und Farbe an und exportieren Sie ein Beispiel oder CSS.'],
    ['Laboratorio tipografico e tester di font', 'Prova i font con il tuo testo, regola dimensione, peso, spaziatura e colore, poi esporta un campione o il CSS.'],
    ['Typografilabb och typsnittstestare', 'Testa typsnitt med din egen text, justera storlek, vikt, avstånd och färg och exportera ett prov eller CSS.'],
    ['Laboratorium typografii i tester fontów', 'Testuj fonty na własnym tekście, dostosuj rozmiar, grubość, odstępy i kolor, a następnie wyeksportuj próbkę lub CSS.'],
    ['Tipografi Alanı ve Yazı Tipi Test Aracı', 'Yazı tiplerini kendi metninizle test edin; boyut, kalınlık, boşluk ve rengi ayarlayıp örnek veya CSS dışa aktarın.'],
    ['مختبر الطباعة وتجربة الخطوط', 'اختبر الخطوط بنصك الخاص، واضبط الحجم والوزن والتباعد واللون، ثم صدّر عينة أو شيفرة CSS.'],
  ],
  'color-guide': [
    ['Color Guide for Palettes and Contrast', 'Get guidance on building a palette, assigning color roles, and improving a text and background color pair.'],
    ['Guide des palettes et du contraste', 'Obtenez des conseils pour construire une palette, attribuer des rôles aux couleurs et améliorer le contraste entre le texte et son fond.'],
    ['Guía de paletas y contraste', 'Recibe orientación para crear una paleta, asignar roles a los colores y mejorar el contraste entre el texto y su fondo.'],
    ['Guia de paletas e contraste', 'Obtenha orientação para criar uma paleta, atribuir funções às cores e melhorar o contraste entre o texto e o fundo.'],
    ['Farbassistent für Paletten und Kontrast', 'Erhalten Sie Hilfe beim Erstellen einer Palette, beim Zuweisen von Farbrollen und beim Verbessern des Textkontrasts.'],
    ['Guida ai colori per palette e contrasto', 'Ricevi consigli pratici per creare una palette, assegnare ruoli ai colori e migliorare il contrasto tra testo e sfondo.'],
    ['Färgguide för paletter och kontrast', 'Få vägledning om hur du bygger en palett, tilldelar färgroller och förbättrar kontrasten mellan text och bakgrund.'],
    ['Przewodnik po paletach i kontraście', 'Uzyskaj wskazówki dotyczące tworzenia palety, przypisywania ról kolorom i poprawy kontrastu tekstu na tle.'],
    ['Paletler ve Kontrast için Renk Rehberi', 'Palet oluşturma, renk rolleri atama ve metin ile arka plan arasındaki kontrastı iyileştirme konusunda rehberlik alın.'],
    ['دليل الألوان للوحات والتباين', 'احصل على إرشادات لبناء لوحة ألوان، وتعيين أدوار الألوان، وتحسين تباين النص مع الخلفية.'],
  ],
  contact: [
    ['Contact and Support', 'Contact Color Kitchen for product support, accessibility, privacy, or questions about licensing.'],
    ['Contact et assistance', 'Contactez Color Kitchen pour toute question sur l’assistance, l’accessibilité, la confidentialité ou les licences.'],
    ['Contacto y soporte', 'Contacta con Color Kitchen para consultas de soporte, accesibilidad, privacidad o licencias.'],
    ['Contacto e suporte', 'Contacte a Color Kitchen para questões de suporte, acessibilidade, privacidade ou licenciamento.'],
    ['Kontakt und Support', 'Kontaktieren Sie Color Kitchen bei Fragen zu Support, Barrierefreiheit, Datenschutz oder Lizenzen.'],
    ['Contatti e supporto', 'Contatta Color Kitchen per supporto sul prodotto, accessibilità, privacy o domande sulle licenze.'],
    ['Kontakt och support', 'Kontakta Color Kitchen för produktsupport, tillgänglighet, integritet eller frågor om licenser.'],
    ['Kontakt i wsparcie', 'Skontaktuj się z Color Kitchen w sprawach wsparcia, dostępności, prywatności lub licencji.'],
    ['İletişim ve Destek', 'Ürün desteği, erişilebilirlik, gizlilik veya lisanslama soruları için Color Kitchen ile iletişime geçin.'],
    ['التواصل والدعم', 'تواصل مع Color Kitchen لدعم المنتج أو إمكانية الوصول أو الخصوصية أو الأسئلة المتعلقة بالترخيص.'],
  ],
  advertise: [
    ['Advertising Inquiries', 'Read about advertising placements on Color Kitchen and send an advertising inquiry.'],
    ['Demandes publicitaires', 'Découvrez les emplacements publicitaires sur Color Kitchen et envoyez une demande.'],
    ['Consultas publicitarias', 'Consulta los espacios publicitarios de Color Kitchen y envía una consulta.'],
    ['Pedidos de publicidade', 'Consulte os espaços publicitários da Color Kitchen e envie um pedido de informação.'],
    ['Anfragen zu Werbeplätzen', 'Informieren Sie sich über Werbeplätze bei Color Kitchen und senden Sie eine Anfrage.'],
    ['Richieste pubblicitarie', 'Scopri gli spazi pubblicitari su Color Kitchen e invia una richiesta commerciale.'],
    ['Annonsförfrågningar', 'Läs om annonsplatser på Color Kitchen och skicka en annonsförfrågan.'],
    ['Zapytania reklamowe', 'Poznaj możliwości emisji reklam w Color Kitchen i wyślij zapytanie reklamowe.'],
    ['Reklam Başvuruları', 'Color Kitchen üzerindeki reklam yerleşimleri hakkında bilgi alın ve reklam talebi gönderin.'],
    ['استفسارات الإعلان', 'اطلع على مساحات الإعلان المتاحة في Color Kitchen وأرسل استفسارًا إعلانيًا.'],
  ],
} as const satisfies Partial<Record<Screen, LocalizedMetadata>>;

export const publicScreens = Object.keys(pages) as (keyof typeof pages)[];

export function pageSeo(locale: Locale, screen: Screen): Metadata | undefined {
  return Object.hasOwn(pages, screen) ? pages[screen as keyof typeof pages][locales.indexOf(locale)] : undefined;
}

const seoLabelList = [
  { breadcrumb: 'Breadcrumb', image: 'Color Kitchen wordmark above five color swatches', codes: 'Palette color codes',
    palette: 'Color Palette', gradient: 'CSS Gradient', font: 'Font Preview', collections: 'Browse collections' },
  { breadcrumb: 'Fil d’Ariane', image: 'Nom Color Kitchen au-dessus de cinq échantillons de couleur', codes: 'Codes des couleurs de la palette',
    palette: 'Palette de couleurs', gradient: 'Dégradé CSS', font: 'Aperçu de la police', collections: 'Explorer les collections' },
  { breadcrumb: 'Ruta de navegación', image: 'Nombre Color Kitchen sobre cinco muestras de color', codes: 'Códigos de color de la paleta',
    palette: 'Paleta de colores', gradient: 'Degradado CSS', font: 'Vista previa de la fuente', collections: 'Explorar colecciones' },
  { breadcrumb: 'Percurso de navegação', image: 'Nome Color Kitchen acima de cinco amostras de cor', codes: 'Códigos de cor da paleta',
    palette: 'Paleta de cores', gradient: 'Degradê CSS', font: 'Pré-visualização da fonte', collections: 'Explorar coleções' },
  { breadcrumb: 'Brotkrümelnavigation', image: 'Schriftzug Color Kitchen über fünf Farbmustern', codes: 'Farbcodes der Palette',
    palette: 'Farbpalette', gradient: 'CSS-Farbverlauf', font: 'Schriftvorschau', collections: 'Sammlungen entdecken' },
  { breadcrumb: 'Percorso di navigazione', image: 'Logo Color Kitchen sopra cinque campioni di colore', codes: 'Codici colore della palette',
    palette: 'Palette di colori', gradient: 'Sfumatura CSS', font: 'Anteprima font', collections: 'Sfoglia le collezioni' },
  { breadcrumb: 'Brödsmulor', image: 'Ordmärket Color Kitchen ovanför fem färgprover', codes: 'Palettens färgkoder',
    palette: 'Färgpalett', gradient: 'CSS-gradient', font: 'Förhandsvisning av typsnitt', collections: 'Bläddra i samlingar' },
  { breadcrumb: 'Ścieżka nawigacji', image: 'Logo Color Kitchen nad pięcioma próbkami kolorów', codes: 'Kody kolorów palety',
    palette: 'Paleta kolorów', gradient: 'Gradient CSS', font: 'Podgląd fontu', collections: 'Przeglądaj kolekcje' },
  { breadcrumb: 'İçerik haritası', image: 'Beş renk örneğinin üzerinde Color Kitchen logosu', codes: 'Palet renk kodları',
    palette: 'Renk Paleti', gradient: 'CSS Gradyanı', font: 'Yazı Tipi Önizlemesi', collections: 'Koleksiyonlara göz at' },
  { breadcrumb: 'مسار التنقل', image: 'شعار Color Kitchen فوق خمس عينات لونية', codes: 'رموز ألوان اللوحة',
    palette: 'لوحة ألوان', gradient: 'تدرج CSS', font: 'معاينة الخط', collections: 'تصفح المجموعات' },
] as const;

export function seoLabels(locale: Locale) {
  return seoLabelList[locales.indexOf(locale)]!;
}

const globalKeywords: Record<Locale, string> = {
  en: 'color kitchen, colour kitchen, coolor, color, colour, couleur, color palette, colour palette, color palettes, colour palettes, color scheme, colour schemes, color combinations, color theme, color themes, color palette generator, colour palette generator, color scheme generator, random color palette generator, ui color palette generator, color wheel generator, css gradient generator, html gradient, css gradient, color hexadecimal, hexadecimal color, hex color codes, html color codes, color names, colour names, color picker, colour picker, color wheel, colour wheel, hex color wheel, color palette from image, extract color palette from image, image color picker, web color schemes, website color palette, ui color palette, brand color palette, complementary colors, analogous colors, triadic color scheme, monochromatic color palette, pastel color palette, vintage color palette, aesthetic color palette, neutral color palette, pretty colors',
  fr: 'color kitchen, colour kitchen, couleur, couleurs, color, colour, coolor, palette de couleurs, palettes de couleurs, schéma de couleurs, schémas de couleurs, associations de couleurs, thème de couleurs, thèmes de couleurs, générateur de palettes de couleurs, générateur de schémas de couleurs, générateur aléatoire de palettes de couleurs, générateur de palette UI, générateur de roue chromatique, générateur de dégradés css, dégradé html, dégradé css, css gradient generator, couleur hexadécimale, code couleur hexadécimal, codes couleur hex, color hexadecimal, noms de couleurs, palette de couleurs depuis une image, extraire une palette de couleurs d’une image, pipette couleur sur image, roue chromatique, cercle chromatique hex, sélecteur de couleur, palettes web, palette de couleurs site web, palette de couleurs UI, palette de couleurs de marque, couleurs complémentaires, couleurs analogues, harmonie triadique, palette de couleurs monochromatique, palette de couleurs pastel, palette de couleurs vintage, palette de couleurs esthétique, palette de couleurs neutres, jolies couleurs',
  es: 'color kitchen, colour kitchen, color, colores, colour, coolor, couleur, paleta de colores, paletas de colores, esquema de colores, esquemas de colores, combinaciones de colores, tema de colores, temas de colores, generador de paletas de colores, generador de esquemas de colores, generador aleatorio de paletas de colores, generador de paletas UI, generador de círculo cromático, generador de degradados css, degradado html, degradado css, css gradient generator, color hexadecimal, colores hexadecimales, código de color hexadecimal, códigos de color hex, nombres de colores, paleta de colores a partir de una imagen, extraer paleta de colores de una imagen, selector de color de imagen, círculo cromático, rueda de colores hex, selector de color, esquemas de colores web, paleta de colores para sitio web, paleta de colores UI, paleta de colores de marca, colores complementarios, colores análogos, esquema de colores triádico, paleta de colores monocromática, paleta de colores pastel, paleta de colores vintage, paleta de colores estética, paleta de colores neutros, colores bonitos',
  pt: 'color kitchen, colour kitchen, cor, cores, color, colour, coolor, couleur, paleta de cores, paletas de cores, esquema de cores, esquemas de cores, combinações de cores, tema de cores, temas de cores, gerador de paletas de cores, gerador de esquemas de cores, gerador aleatório de paletas de cores, gerador de paleta UI, gerador de círculo cromático, gerador de degradês css, degradê html, degradê css, degradado html, css gradient generator, cor hexadecimal, cores hexadecimais, código de cor hexadecimal, color hexadecimal, códigos de cores hex, nomes de cores, paleta de cores a partir de uma imagem, extrair paleta de cores de uma imagem, seletor de cores de imagem, círculo cromático, roda de cores hex, seletor de cores, esquemas de cores web, paleta de cores para site, paleta de cores UI, paleta de cores de marca, cores complementares, cores análogas, esquema de cores triádico, paleta de cores monocromática, paleta de cores pastel, paleta de cores vintage, paleta de cores estética, paleta de cores neutras, cores bonitas',
  de: 'color kitchen, colour kitchen, Farbe, Farben, color, colour, coolor, couleur, Farbpalette, Farbpaletten, Farbschema, Farbschemata, Farbkombinationen, Farbthema, Farbthemen, Farbpaletten-Generator, Farbschema-Generator, Zufalls-Farbpaletten-Generator, UI-Farbpaletten-Generator, Farbkreis-Generator, CSS-Farbverlauf-Generator, HTML-Farbverlauf, CSS-Farbverlauf, css gradient generator, hexadezimale Farbe, Hex-Farbcode, HTML-Farbcodes, HEX-Farbcodes, color hexadecimal, Farbnamen, Farbpalette aus Bild, Farbpalette aus Bild extrahieren, Bild-Farbwähler, Farbkreis, HEX-Farbkreis, Farbwähler, Web-Farbschemata, Website-Farbpalette, UI-Farbpalette, Marken-Farbpalette, Komplementärfarben, analoge Farben, triadisches Farbschema, monochromatische Farbpalette, Pastell-Farbpalette, Vintage-Farbpalette, ästhetische Farbpalette, neutrale Farbpalette, schöne Farben',
  it: 'color kitchen, colour kitchen, colore, colori, color, colour, coolor, couleur, palette colori, palette di colori, schema colori, schemi di colori, combinazioni di colori, tema colori, temi di colori, generatore di palette colori, generatore di schemi colori, generatore casuale di palette colori, generatore palette UI, generatore ruota dei colori, generatore di sfumature css, sfumatura html, sfumatura css, css gradient generator, colore esadecimale, codice colore esadecimale, codici colore hex, color hexadecimal, nomi dei colori, palette colori da immagine, estrarre palette colori da immagine, selettore colore da immagine, ruota dei colori, cerchio cromatico hex, selettore di colori, schemi colori web, palette colori sito web, palette colori UI, palette colori brand, colori complementari, colori analoghi, schema colori triadico, palette colori monocromatica, palette colori pastello, palette colori vintage, palette colori estetica, palette colori neutri, bei colori',
  sv: 'color kitchen, colour kitchen, färg, färger, color, colour, coolor, couleur, färgpalett, färgpaletter, färgschema, färgscheman, färgkombinationer, färgtema, färgteman, färgpalettgenerator, färgschemagenerator, slumpmässig färgpalettgenerator, UI-färgpalettgenerator, färghjulsgenerator, css-gradientgenerator, html-gradient, css-gradient, css gradient generator, hexadecimal färg, hexadecimal färgkod, hex-färgkoder, color hexadecimal, färgnamn, färgpalett från bild, extrahera färgpalett från bild, färgväljare från bild, färghjul, hex-färghjul, färgväljare, webbfärgscheman, färgpalett för webbplats, UI-färgpalett, varumärkespalett, komplementfärger, analoga färger, triadiskt färgschema, monokromatisk färgpalett, pastellfärgpalett, vintagefärgpalett, estetisk färgpalett, neutral färgpalett, fina färger',
  pl: 'color kitchen, colour kitchen, kolor, kolory, color, colour, coolor, couleur, paleta kolorów, palety kolorów, schemat kolorów, schematy kolorów, kombinacje kolorów, motyw kolorystyczny, motywy kolorystyczne, generator palet kolorów, generator schematów kolorów, losowy generator palet kolorów, generator palet UI, generator koła barw, generator gradientów css, gradient html, gradient css, css gradient generator, kolor szesnastkowy, kod koloru szesnastkowego, kody kolorów hex, color hexadecimal, nazwy kolorów, paleta kolorów ze zdjęcia, wydobyj paletę kolorów z obrazu, próbnik kolorów z obrazu, koło barw, koło kolorów hex, próbnik kolorów, palety kolorów na stronę, paleta kolorów strony internetowej, paleta kolorów UI, paleta kolorów marki, kolory dopełniające, kolory analogiczne, schemat triadyczny, paleta monochromatyczna, paleta pastelowa, paleta vintage, estetyczna paleta kolorów, neutralna paleta kolorów, ładne kolory',
  tr: 'color kitchen, colour kitchen, renk, renkler, color, colour, coolor, couleur, renk paleti, renk paletleri, renk şeması, renk şemaları, renk kombinasyonları, renk teması, renk temaları, renk paleti oluşturucu, renk şeması oluşturucu, rastgele renk paleti oluşturucu, UI renk paleti oluşturucu, renk çarkı oluşturucu, css gradyan oluşturucu, html gradyan, css gradyan, css gradient generator, onaltılık renk kodu, hexadecimal renk, hex renk kodları, color hexadecimal, renk isimleri, görselden renk paleti, resimden renk paleti çıkarma, görsel renk seçici, renk çarkı, hex renk çarkı, renk seçici, web renk şemaları, web sitesi renk paleti, UI renk paleti, marka renk paleti, tamamlayıcı renkler, benzer renkler, üçlü renk şeması, monokromatik renk paleti, pastel renk paleti, vintage renk paleti, estetik renk paleti, nötr renk paleti, güzel renkler',
  ar: 'color kitchen، colour kitchen، لون، ألوان، color، colour، coolor، couleur، لوحة ألوان، لوحات ألوان، مخطط ألوان، مخططات ألوان، تنسيق الألوان، ثيم ألوان، ثيمات ألوان، مولد لوحات الألوان، مولد مخططات الألوان، مولد لوحة ألوان عشوائية، مولد لوحة ألوان واجهة المستخدم، مولد عجلة الألوان، مولد تدرجات css، تدرج html، تدرج css، css gradient generator، لون سداسي عشري، رمز لون سداسي عشري، رموز ألوان hex، color hexadecimal، أسماء الألوان، لوحة ألوان من صورة، استخراج لوحة ألوان من صورة، أداة التقاط الألوان من الصور، عجلة الألوان، عجلة ألوان hex، منتقي الألوان، ألوان مواقع الويب، لوحة ألوان موقع إلكتروني، لوحة ألوان UI، لوحة ألوان العلامة التجارية، ألوان متكاملة، ألوان متجاورة، نظام ألوان ثلاثي، لوحة ألوان أحادية اللون، لوحة ألوان باستيل، لوحة ألوان كلاسيكية، لوحة ألوان جمالية، لوحة ألوان محايدة، ألوان جميلة',
};

export function seoKeywords(locale: Locale) {
  return globalKeywords[locale];
}

export function joinSeoKeywords(locale: Locale, extra: readonly string[] | undefined) {
  const base = globalKeywords[locale];
  if (!extra?.length) return base;
  const separator = locale === 'ar' ? '، ' : ', ';
  const seen = new Set(base.split(/[,،]/).map(item => item.trim().toLocaleLowerCase(locale)));
  const unique: string[] = [];
  for (const raw of extra) {
    const term = raw.trim();
    if (!term) continue;
    const key = term.toLocaleLowerCase(locale);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(term);
  }
  return unique.length ? unique.join(separator) + separator + base : base;
}

const screenExtraKeywords: Partial<Record<Screen, Record<Locale, readonly string[]>>> = {
  colors: {
    en: ['hexadecimal color codes', 'html color codes', 'css named colors', 'colour codes', '00ff00'],
    fr: ['codes couleur hexadécimaux', 'codes couleur html', 'noms de couleurs css', '00ff00'],
    es: ['color hexadecimal', 'códigos de color hexadecimal', 'colores html', 'nombres de colores css'],
    pt: ['cor hexadecimal', 'códigos de cor hexadecimal', 'cores html', 'nomes de cores css'],
    de: ['hexadezimale Farbcodes', 'HTML-Farbcodes', 'CSS-Farbnamen', 'Farbtabelle'],
    it: ['codici colore esadecimali', 'codici colore html', 'nomi dei colori css'],
    sv: ['hexadecimala färgkoder', 'html-färgkoder', 'css-färgnamn'],
    pl: ['szesnastkowe kody kolorów', 'kody kolorów html', 'nazwy kolorów css'],
    tr: ['onaltılık renk kodları', 'html renk kodları', 'css renk isimleri'],
    ar: ['رموز الألوان السداسية العشرية', 'رموز ألوان HTML', 'أسماء ألوان CSS'],
  },
  'color-inspector': {
    en: ['hexadecimal color converter', 'hex to rgb', 'colour converter', 'color code converter'],
    fr: ['convertisseur couleur hexadécimale', 'hex vers rgb', 'code couleur hexadécimal'],
    es: ['conversor color hexadecimal', 'hex a rgb', 'código de color hexadecimal'],
    pt: ['conversor cor hexadecimal', 'hex para rgb', 'código de cor hexadecimal'],
    de: ['Hexadezimal-Farbcode Umrechner', 'HEX in RGB', 'Farbcode Konverter'],
    it: ['convertitore colore esadecimale', 'da hex a rgb', 'codice colore esadecimale'],
    sv: ['hexadecimal färgkonverterare', 'hex till rgb', 'färgkodskonverterare'],
    pl: ['konwerter kolorów szesnastkowych', 'hex na rgb', 'przelicznik kolorów'],
    tr: ['onaltılık renk dönüştürücü', 'hex rgb dönüştürme', 'renk kodu dönüştürücü'],
    ar: ['محول الألوان السداسية العشرية', 'تحويل HEX إلى RGB', 'محول رموز الألوان'],
  },
  gradients: {
    en: ['css gradients', 'html gradient', 'linear gradient css', 'radial gradient css', 'conic gradient css'],
    fr: ['dégradés css', 'dégradé html', 'dégradé linéaire css', 'dégradé radial css'],
    es: ['degradado html', 'degradados css', 'degradado lineal css', 'degradado radial css'],
    pt: ['degradê html', 'degradês css', 'degradado html', 'degradê linear css'],
    de: ['CSS-Farbverlauf', 'HTML-Farbverlauf', 'linearer Farbverlauf CSS', 'radialer Farbverlauf CSS'],
    it: ['sfumature css', 'sfumatura html', 'sfumatura lineare css', 'sfumatura radiale css'],
    sv: ['css-gradienter', 'html-gradient', 'linjär gradient css', 'radiell gradient css'],
    pl: ['gradienty css', 'gradient html', 'gradient liniowy css', 'gradient radialny css'],
    tr: ['css gradyanları', 'html gradyan', 'doğrusal gradyan css', 'radyal gradyan css'],
    ar: ['تدرجات CSS', 'تدرج HTML', 'تدرج خطي CSS', 'تدرج شعاعي CSS'],
  },
  'gradient-studio': {
    en: ['css gradient generator', 'html gradient generator', 'css gradient maker', 'linear gradient generator'],
    fr: ['générateur de dégradés css', 'générateur de dégradé html', 'dégradé html', 'css gradient generator'],
    es: ['generador de degradados css', 'generador de degradado html', 'degradado html', 'css gradient generator'],
    pt: ['gerador de degradês css', 'gerador de degradê html', 'degradê html', 'degradado html', 'css gradient generator'],
    de: ['CSS-Farbverlauf-Generator', 'HTML-Farbverlauf-Generator', 'HTML-Farbverlauf', 'css gradient generator'],
    it: ['generatore di sfumature css', 'generatore di sfumature html', 'sfumatura html', 'css gradient generator'],
    sv: ['css-gradientgenerator', 'html-gradientgenerator', 'html-gradient', 'css gradient generator'],
    pl: ['generator gradientów css', 'generator gradientów html', 'gradient html', 'css gradient generator'],
    tr: ['css gradyan oluşturucu', 'html gradyan oluşturucu', 'html gradyan', 'css gradient generator'],
    ar: ['مولد تدرجات CSS', 'مولد تدرجات HTML', 'تدرج HTML', 'css gradient generator'],
  },
};

export function pageExtraKeywords(locale: Locale, screen: Screen): readonly string[] | undefined {
  return screenExtraKeywords[screen]?.[locale];
}

const colorLocaleSynonyms: Partial<Record<Locale, Record<string, readonly string[]>>> = {
  de: { lime: ['Limette'] },
  pt: { yellowgreen: ['verde-amarelado'] },
};

const colorDetailWords: Record<Locale, Readonly<{ word: string; hexLabel: string }>> = {
  en: { word: 'color', hexLabel: 'hexadecimal' },
  fr: { word: 'couleur', hexLabel: 'hexadécimal' },
  es: { word: 'color', hexLabel: 'hexadecimal' },
  pt: { word: 'cor', hexLabel: 'hexadecimal' },
  de: { word: 'Farbe', hexLabel: 'hexadezimal' },
  it: { word: 'colore', hexLabel: 'esadecimale' },
  sv: { word: 'färg', hexLabel: 'hexadecimal' },
  pl: { word: 'kolor', hexLabel: 'szesnastkowy' },
  tr: { word: 'rengi', hexLabel: 'onaltılık' },
  ar: { word: 'لون', hexLabel: 'سداسي عشري' },
};

export function colorDetailSeo(locale: Locale, input: Readonly<{
  title: string; slug: string; keyword?: string; hex: string; rgb: string; aliases?: readonly string[];
}>) {
  const { title, slug, hex, rgb, aliases = [] } = input;
  const keyword = input.keyword ?? slug;
  const bareHex = hex.startsWith('#') ? hex.slice(1) : hex;
  const bareLower = bareHex.toLowerCase();
  const { word } = colorDetailWords[locale];
  const synonyms = [...(colorLocaleSynonyms[locale]?.[slug] ?? [])];
  if (title.includes(' ')) {
    const hyphenated = title.replace(/\s+/g, '-');
    if (!synonyms.some(item => item.toLocaleLowerCase(locale) === hyphenated.toLocaleLowerCase(locale))) {
      synonyms.push(hyphenated);
    }
  } else if (title.includes('-')) {
    const spaced = title.replace(/-/g, ' ');
    if (!synonyms.some(item => item.toLocaleLowerCase(locale) === spaced.toLocaleLowerCase(locale))) {
      synonyms.push(spaced);
    }
  }
  const primarySynonym = colorLocaleSynonyms[locale]?.[slug]?.[0];
  const titleWithSynonym = primarySynonym && !title.toLocaleLowerCase(locale).includes(primarySynonym.toLocaleLowerCase(locale))
    ? `${title} (${primarySynonym})`
    : primarySynonym && locale === 'de' && slug === 'lime'
      ? `${title} (${primarySynonym})`
      : title;

  const seoTitles: Record<Locale, string> = {
    en: `${title} Color (${hex}) – HEX & RGB`,
    fr: `Couleur ${title} (${hex}) – HEX et RGB`,
    es: `Color ${title} (${hex}) – HEX y RGB`,
    pt: `${title} Cor (${hex}) – HEX e RGB`,
    de: `${titleWithSynonym} Farbe (${hex}) – HEX & RGB`,
    it: `Colore ${title} (${hex}) – HEX e RGB`,
    sv: `${title} färg (${hex}) – HEX & RGB`,
    pl: `Kolor ${title} (${hex}) – HEX i RGB`,
    tr: `${title} Rengi (${hex}) – HEX ve RGB`,
    ar: `لون ${title} (${hex}) – HEX وRGB`,
  };

  const descriptions: Record<Locale, string> = {
    en: `${title} color (colour) hexadecimal code ${hex} (${bareHex}), ${rgb}, CSS keyword ${keyword}. Copy HEX or explore matching palettes on Color Kitchen.`,
    fr: `Couleur ${title} : code hexadécimal ${hex} (${bareHex}), ${rgb} et mot-clé CSS ${keyword}. Copiez le code HEX ou explorez des palettes sur Color Kitchen.`,
    es: `Color ${title} hexadecimal ${hex} (${bareHex}), ${rgb} y palabra clave CSS ${keyword}. Copia el código HEX o explora paletas en Color Kitchen.`,
    pt: `${title} cor hexadecimal ${hex} (${bareHex}), ${rgb} e palavra-chave CSS ${keyword}. Copie o código HEX ou explore paletas na Color Kitchen.`,
    de: `${titleWithSynonym} Farbe: hexadezimaler Farbcode ${hex} (${bareHex}), ${rgb} und CSS-Name ${keyword}. HEX-Code kopieren oder passende Paletten entdecken.`,
    it: `Colore ${title}: codice esadecimale ${hex} (${bareHex}), ${rgb} e parola chiave CSS ${keyword}. Copia il codice HEX o scopri palette abbinate.`,
    sv: `${title} färg: hexadecimal färgkod ${hex} (${bareHex}), ${rgb} och CSS-nyckelord ${keyword}. Kopiera HEX-kod eller utforska paletter på Color Kitchen.`,
    pl: `Kolor ${title}: kod szesnastkowy ${hex} (${bareHex}), ${rgb} oraz nazwa CSS ${keyword}. Skopiuj kod HEX lub odkryj pasujące palety w Color Kitchen.`,
    tr: `${title} rengi onaltılık (HEX) kodu ${hex} (${bareHex}), ${rgb} ve CSS adı ${keyword}. HEX kodunu kopyalayın veya uyumlu paletleri keşfedin.`,
    ar: `لون ${title}: الرمز السداسي العشري ${hex} (${bareHex})، وقيمة ${rgb} واسم CSS ${keyword}. انسخ رمز HEX أو استكشف لوحات الألوان في Color Kitchen.`,
  };

  const keywords: string[] = [
    `${title} ${word}`,
    `${word} ${title}`,
    hex,
    bareHex,
    bareLower,
    keyword,
    ...aliases,
    ...synonyms.flatMap(syn => [syn, `${syn} ${word}`, `${word} ${syn}`]),
  ];
  if (locale === 'en') {
    keywords.push(`colour ${title}`, `${title} colour`, `coolor ${title}`);
  }
  if (locale === 'tr') {
    keywords.push(`${title} renk`);
  }

  return { seoTitle: seoTitles[locale], description: descriptions[locale], keywords };
}

export function gradientDetailSeo(locale: Locale, input: Readonly<{ title: string; summary: string; type?: string }>) {
  const { title, summary } = input;
  const label = seoLabels(locale).gradient;
  const htmlTerms: Record<Locale, readonly string[]> = {
    en: ['css gradient', 'html gradient', 'css gradient generator'],
    fr: ['dégradé css', 'dégradé html', 'générateur de dégradés css'],
    es: ['degradado css', 'degradado html', 'generador de degradados css'],
    pt: ['degradê css', 'degradê html', 'degradado html', 'gerador de degradês css'],
    de: ['CSS-Farbverlauf', 'HTML-Farbverlauf', 'CSS-Farbverlauf-Generator'],
    it: ['sfumatura css', 'sfumatura html', 'generatore di sfumature css'],
    sv: ['css-gradient', 'html-gradient', 'css-gradientgenerator'],
    pl: ['gradient css', 'gradient html', 'generator gradientów css'],
    tr: ['css gradyan', 'html gradyan', 'css gradyan oluşturucu'],
    ar: ['تدرج CSS', 'تدرج HTML', 'مولد تدرجات CSS'],
  };
  return {
    seoTitle: `${title} · ${label}`,
    description: summary,
    keywords: [title, `${title} ${label}`, ...htmlTerms[locale]],
  };
}

