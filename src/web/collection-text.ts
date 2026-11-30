import type { Locale } from '../model/locales.js';
import { translate, type Translation } from './ui.js';

const text = {
  local: [
    'Saved on this device', 'Sur cet appareil', 'Guardado en este dispositivo', 'Guardado neste dispositivo', 'Auf diesem Gerät gespeichert',
    'Salvato su questo dispositivo', 'Sparat på den här enheten', 'Zapisano na tym urządzeniu', 'Bu cihazda kayıtlı', 'محفوظ على هذا الجهاز',
  ],
  search: [
    'Search by name or tag', 'Rechercher par nom ou étiquette', 'Buscar por nombre o etiqueta', 'Pesquisar por nome ou etiqueta', 'Nach Name oder Schlagwort suchen',
    'Cerca per nome o tag', 'Sök efter namn eller tagg', 'Szukaj według nazwy lub tagu', 'Ad veya etikete göre ara', 'ابحث بالاسم أو الوسم',
  ],
  tags: [
    'Tags, separated by commas', 'Étiquettes séparées par des virgules', 'Etiquetas separadas por comas', 'Etiquetas separadas por vírgulas', 'Schlagwörter, durch Kommas getrennt',
    'Tag separati da virgole', 'Taggar, åtskilda med kommatecken', 'Tagi oddzielone przecinkami', 'Virgülle ayrılmış etiketler', 'وسوم مفصولة بفواصل',
  ],
  empty: [
    'No matching saved items.', 'Aucun élément enregistré correspondant.', 'Ningún elemento guardado coincide.', 'Nenhum item guardado corresponde.', 'Keine passenden gespeicherten Elemente.',
    'Nessun elemento salvato corrispondente.', 'Inga sparade objekt matchar.', 'Brak pasujących zapisanych elementów.', 'Eşleşen kayıtlı öğe yok.', 'لا توجد عناصر محفوظة مطابقة.',
  ],
  open: [
    'Open in editor', 'Ouvrir dans l’éditeur', 'Abrir en el editor', 'Abrir no editor', 'Im Editor öffnen',
    'Apri nell’editor', 'Öppna i redigeraren', 'Otwórz w edytorze', 'Düzenleyicide aç', 'افتح في المحرر',
  ],
  duplicate: [
    'Duplicate', 'Dupliquer', 'Duplicar', 'Duplicar', 'Duplizieren',
    'Duplica', 'Duplicera', 'Duplikuj', 'Çoğalt', 'تكرار',
  ],
  copySuffix: [
    'Copy', 'Copie', 'Copia', 'Cópia', 'Kopie',
    'Copia', 'Kopia', 'Kopia', 'Kopya', 'نسخة',
  ],
  remove: [
    'Delete', 'Supprimer', 'Eliminar', 'Eliminar', 'Löschen',
    'Elimina', 'Ta bort', 'Usuń', 'Sil', 'حذف',
  ],
  undo: [
    'Undo deletion', 'Annuler la suppression', 'Deshacer eliminación', 'Anular eliminação', 'Löschen rückgängig machen',
    'Annulla eliminazione', 'Ångra borttagning', 'Cofnij usunięcie', 'Silmeyi geri al', 'التراجع عن الحذف',
  ],
  confirmOpen: [
    'Replace the active unsaved draft? Cancel to keep it and export a backup first.',
    'Remplacer le brouillon non enregistré ? Annulez pour le conserver et l’exporter.',
    '¿Sustituir el borrador sin guardar? Cancela para conservarlo y exportarlo.',
    'Substituir o rascunho não guardado? Cancele para o manter e exportar.',
    'Ungespeicherten Entwurf ersetzen? Brechen Sie ab, um ihn zu behalten und zu exportieren.',
    'Sostituire la bozza attiva non salvata? Annulla per conservarla ed esportare prima una copia.',
    'Ersätta det aktiva osparade utkastet? Avbryt för att behålla det och exportera en säkerhetskopia först.',
    'Zastąpić aktywny niezapisany szkic? Anuluj, aby go zachować i najpierw wyeksportować kopię.',
    'Kaydedilmemiş etkin taslak değiştirilsin mi? Korumak ve önce yedek dışa aktarmak için iptal edin.',
    'هل تريد استبدال المسودة النشطة غير المحفوظة؟ ألغِ للاحتفاظ بها وتصدير نسخة احتياطية أولًا.',
  ],
  export: [
    'Export', 'Exporter', 'Exportar', 'Exportar', 'Exportieren',
    'Esporta', 'Exportera', 'Eksportuj', 'Dışa aktar', 'تصدير',
  ],
  close: [
    'Close', 'Fermer', 'Cerrar', 'Fechar', 'Schließen',
    'Chiudi', 'Stäng', 'Zamknij', 'Kapat', 'إغلاق',
  ],
  format: [
    'Format', 'Format', 'Formato', 'Formato', 'Format',
    'Formato', 'Format', 'Format', 'Biçim', 'التنسيق',
  ],
  download: [
    'Download', 'Télécharger', 'Descargar', 'Descarregar', 'Herunterladen',
    'Scarica', 'Ladda ner', 'Pobierz', 'İndir', 'تنزيل',
  ],
  copy: [
    'Copy text', 'Copier le texte', 'Copiar texto', 'Copiar texto', 'Text kopieren',
    'Copia testo', 'Kopiera text', 'Kopiuj tekst', 'Metni kopyala', 'نسخ النص',
  ],
  copied: [
    'Copied.', 'Copié.', 'Copiado.', 'Copiado.', 'Kopiert.',
    'Copiato.', 'Kopierat.', 'Skopiowano.', 'Kopyalandı.', 'تم النسخ.',
  ],
  select: [
    'Select and copy the text below.', 'Sélectionnez et copiez le texte ci-dessous.', 'Selecciona y copia el texto.', 'Selecione e copie o texto.', 'Text unten markieren und kopieren.',
    'Seleziona e copia il testo qui sotto.', 'Markera och kopiera texten nedan.', 'Zaznacz i skopiuj poniższy tekst.', 'Aşağıdaki metni seçip kopyalayın.', 'حدّد النص أدناه وانسخه.',
  ],
  content: [
    'Export contents', 'Contenu exporté', 'Contenido exportado', 'Conteúdo exportado', 'Exportinhalt',
    'Contenuto esportato', 'Exportinnehåll', 'Zawartość eksportu', 'Dışa aktarma içeriği', 'محتوى التصدير',
  ],
  share: [
    'Palette share link', 'Lien de partage', 'Enlace de paleta', 'Ligação da paleta', 'Palettenlink',
    'Link di condivisione palette', 'Delningslänk för palett', 'Link do udostępnienia palety', 'Palet paylaşım bağlantısı', 'رابط مشاركة اللوحة',
  ],
  shared: [
    'Preview shared colors', 'Aperçu des couleurs partagées', 'Vista previa de colores compartidos', 'Pré-visualizar cores partilhadas', 'Geteilte Farben ansehen',
    'Anteprima colori condivisi', 'Förhandsgranska delade färger', 'Podgląd udostępnionych kolorów', 'Paylaşılan renkleri önizle', 'معاينة الألوان المشاركة',
  ],
  privacy: [
    'Anyone with the link can see its ordered colors and role bindings. The link omits names, images and history.',
    'Le lien contient les couleurs ordonnées et leurs rôles, sans noms, images ni historique.',
    'El enlace incluye los colores ordenados y sus roles, sin nombres, imágenes ni historial.',
    'A ligação contém as cores ordenadas e as funções, sem nomes, imagens ou histórico.',
    'Der Link enthält die geordneten Farben und Rollen. Namen, Bilder und Verlauf bleiben auf dem Gerät.',
    'Chiunque abbia il link può vedere i colori ordinati e i relativi ruoli. Il link omette nomi, immagini e cronologia.',
    'Alla med länken kan se palettens färger och roller. Länken utelämnar namn, bilder och historik.',
    'Każdy posiadający link zobaczy uporządkowane kolory i przypisane role. Link nie zawiera nazw, obrazów ani historii.',
    'Bağlantıya sahip herkes sıralı renkleri ve rol atamalarını görebilir. Bağlantı adları, görselleri ve geçmişi içermez.',
    'يمكن لأي شخص لديه الرابط رؤية الألوان المرتبة وأدوارها. لا يتضمن الرابط الأسماء أو الصور أو السجل.',
  ],
  large: [
    'This palette exceeds the 4 KiB link limit. Choose JSON instead.', 'La palette dépasse 4 Kio. Choisissez JSON.',
    'La paleta supera 4 KiB. Elige JSON.', 'A paleta excede 4 KiB. Escolha JSON.', 'Die Palette überschreitet 4 KiB. Wählen Sie JSON.',
    'Questa palette supera il limite di 4 KiB per il link. Scegli JSON.', 'Paletten överskrider gränsen på 4 KiB för länkar. Välj JSON i stället.',
    'Ta paleta przekracza limit linku 4 KiB. Wybierz zamiast tego JSON.', 'Bu palet 4 KiB bağlantı sınırını aşıyor. Bunun yerine JSON seçin.',
    'تتجاوز هذه اللوحة حد الرابط البالغ 4 كيلوبايت. اختر JSON بدلًا من ذلك.',
  ],
  alpha: [
    'Opaque formats need a chosen background for transparent colors.', 'Les couleurs transparentes exigent un fond pour un format opaque.',
    'Los formatos opacos requieren un fondo para los colores transparentes.', 'Os formatos opacos exigem fundo para cores transparentes.',
    'Undurchsichtige Formate benötigen bei transparenten Farben einen Hintergrund.',
    'I formati opachi richiedono uno sfondo scelto per i colori trasparenti.', 'Ogenomskinliga format kräver en vald bakgrund för transparenta färger.',
    'Formaty nieprzezroczyste wymagają wybrania tła dla kolorów przezroczystych.', 'Opak biçimler, şeffaf renkler için seçili bir arka plan gerektirir.',
    'تتطلب التنسيقات غير الشفافة خلفية مختارة للألوان الشفافة.',
  ],
  gamut: [
    'Rendered files use sRGB. Wide-gamut colors may shift. JSON preserves the source colors.', 'Les images utilisent sRGB. JSON conserve les couleurs sources.',
    'Las imágenes usan sRGB. JSON conserva los colores originales.', 'As imagens usam sRGB. JSON conserva as cores originais.',
    'Bilddateien verwenden sRGB. JSON erhält die Quellfarben.',
    'I file renderizzati usano sRGB. I colori wide-gamut possono cambiare. JSON conserva i colori originali.',
    'Renderade filer använder sRGB. Färger med brett färgomfång kan skifta. JSON bevarar källfärgerna.',
    'Wyrenderowane pliki używają sRGB. Kolory spoza tej przestrzeni mogą się zmienić. JSON zachowuje kolory źródłowe.',
    'Oluşturulan dosyalar sRGB kullanır. Geniş gamutlu renkler kayabilir. JSON kaynak renkleri korur.',
    'تستخدم الملفات المصوّرة مساحة sRGB وقد تتغير الألوان ذات النطاق الواسع. يحفظ JSON الألوان الأصلية.',
  ],
  backing: [
    'Opaque backing', 'Fond opaque', 'Fondo opaco', 'Fundo opaco', 'Undurchsichtiger Hintergrund',
    'Sfondo opaco', 'Ogenomskinlig bakgrund', 'Nieprzezroczyste tło', 'Opak zemin', 'خلفية معتمة',
  ],
  choose: [
    'Choose explicitly', 'Choisir explicitement', 'Elegir explícitamente', 'Escolher explicitamente', 'Ausdrücklich wählen',
    'Scegli esplicitamente', 'Välj uttryckligen', 'Wybierz ręcznie', 'Açıkça seç', 'اختر يدويًا',
  ],
  backingRequired: [
    'Choose an opaque backing to export these transparent colors.', 'Choisissez un fond opaque pour exporter les couleurs transparentes.',
    'Elige un fondo opaco para exportar los colores transparentes.', 'Escolha um fundo opaco para exportar cores transparentes.',
    'Wählen Sie einen undurchsichtigen Hintergrund für transparente Farben.',
    'Scegli uno sfondo opaco per esportare questi colori trasparenti.', 'Välj en ogenomskinlig bakgrund för att exportera dessa transparenta färger.',
    'Wybierz nieprzezroczyste tło, aby wyeksportować te przezroczyste kolory.', 'Bu şeffaf renkleri dışa aktarmak için opak bir zemin seçin.',
    'اختر خلفية معتمة لتصدير هذه الألوان الشفافة.',
  ],
  fallback: [
    'This gradient needs a PNG to preserve its appearance. Select PNG.', 'Choisissez PNG pour conserver ce dégradé.',
    'Elige PNG para conservar este degradado.', 'Escolha PNG para preservar este degradê.', 'Wählen Sie PNG, um den Verlauf zu erhalten.',
    'Questa sfumatura richiede PNG per preservarne l’aspetto. Seleziona PNG.', 'Den här gradienten kräver PNG för att behålla sitt utseende. Välj PNG.',
    'Ten gradient wymaga formatu PNG, aby zachować swój wygląd. Wybierz PNG.', 'Bu gradyanın görünümünü korumak için PNG gerekir. PNG seçin.',
    'يحتاج هذا التدرج إلى تنسيق PNG للحفاظ على مظهره. اختر PNG.',
  ],
  assets: [
    'Include original board images', 'Inclure les images originales', 'Incluir imágenes originales', 'Incluir imagens originais', 'Originalbilder der Moodboards einbeziehen',
    'Includi le immagini originali delle moodboard', 'Inkludera originalbilder för moodboards', 'Dołącz oryginalne obrazy tablic', 'Orijinal pano görsellerini dahil et', 'تضمين صور اللوحات الأصلية',
  ],
  omitted: [
    'Images omitted', 'Images omises', 'Imágenes omitidas', 'Imagens omitidas', 'Ausgelassene Bilder',
    'Immagini omesse', 'Utelämnade bilder', 'Pominięte obrazy', 'Hariç tutulan görseller', 'صور مستبعدة',
  ],
  backup: [
    'Download collection backup', 'Télécharger la sauvegarde', 'Descargar copia de la colección', 'Descarregar cópia da coleção', 'Sammlungssicherung laden',
    'Scarica backup della raccolta', 'Ladda ner säkerhetskopia av samlingen', 'Pobierz kopię zapasową kolekcji', 'Koleksiyon yedeğini indir', 'تنزيل نسخة احتياطية للمجموعة',
  ],
  import: [
    'Preview backup import', 'Prévisualiser l’importation', 'Previsualizar importación', 'Pré-visualizar importação', 'Importvorschau',
    'Anteprima importazione backup', 'Förhandsgranska import av säkerhetskopia', 'Podgląd importu kopii zapasowej', 'Yedek içe aktarımını önizle', 'معاينة استيراد النسخة الاحتياطية',
  ],
  restore: [
    'Restore these items', 'Restaurer ces éléments', 'Restaurar estos elementos', 'Restaurar estes itens', 'Diese Elemente wiederherstellen',
    'Ripristina questi elementi', 'Återställ dessa objekt', 'Przywróć te elementy', 'Bu öğeleri geri yükle', 'استعادة هذه العناصر',
  ],
  restored: [
    'Items restored.', 'Éléments restaurés.', 'Elementos restaurados.', 'Itens restaurados.', 'Elemente wiederhergestellt.',
    'Elementi ripristinati.', 'Objekten har återställts.', 'Przywrócono elementy.', 'Öğeler geri yüklendi.', 'تمت استعادة العناصر.',
  ],
  conflict: [
    'An item already uses this identifier. Your saved work was kept.', 'Un élément utilise déjà cet identifiant. Vos données sont intactes.',
    'Ya existe un elemento con ese identificador. Se ha conservado tu trabajo.', 'Já existe um item com esse identificador. O seu trabalho foi mantido.',
    'Diese Kennung ist schon vergeben. Ihre gespeicherten Daten wurden beibehalten.',
    'Un elemento usa già questo identificatore. Il tuo lavoro salvato è stato mantenuto.', 'Ett objekt använder redan den här identifieraren. Ditt sparade arbete behölls.',
    'Ten identyfikator jest już używany. Twoja zapisana praca została zachowana.', 'Bu kimliği kullanan bir öğe zaten var. Kayıtlı çalışmanız korundu.',
    'يوجد عنصر يستخدم هذا المعرّف بالفعل. تم الاحتفاظ بعملك المحفوظ.',
  ],
  invalid: [
    'The file or export is unavailable. Check the options and try again.', 'Fichier ou export indisponible. Vérifiez les options.',
    'El archivo o la exportación no está disponible. Revisa las opciones.', 'Ficheiro ou exportação indisponível. Verifique as opções.',
    'Datei oder Export ist nicht verfügbar. Prüfen Sie die Optionen.',
    'Il file o l’esportazione non è disponibile. Controlla le opzioni e riprova.', 'Filen eller exporten är inte tillgänglig. Kontrollera alternativen och försök igen.',
    'Plik lub eksport jest niedostępny. Sprawdź opcje i spróbuj ponownie.', 'Dosya veya dışa aktarma kullanılamıyor. Seçenekleri kontrol edip tekrar deneyin.',
    'الملف أو التصدير غير متوفر. تحقق من الخيارات وحاول مرة أخرى.',
  ],
  missing: [
    'The backup omits images required to restore its boards.', 'Il manque des images nécessaires aux planches.', 'Faltan imágenes necesarias para restaurar los tableros.',
    'Faltam imagens necessárias para restaurar os painéis.', 'Für die Moodboards erforderliche Bilder fehlen.',
    'Il backup omette le immagini necessarie per ripristinare le moodboard.', 'Säkerhetskopian saknar bilder som krävs för att återställa dess moodboards.',
    'Kopia zapasowa pomija obrazy wymagane do przywrócenia tablic.', 'Yedek, panoları geri yüklemek için gereken görselleri içermiyor.',
    'تفتقر النسخة الاحتياطية إلى صور لازمة لاستعادة لوحات الإلهام.',
  ],
  storage: [
    'Device storage is unavailable. You can still download a backup of the active draft.', 'Stockage indisponible. Vous pouvez sauvegarder le brouillon actif.',
    'El almacenamiento no está disponible. Aún puedes descargar el borrador activo.', 'O armazenamento não está disponível. Pode descarregar o rascunho ativo.',
    'Gerätespeicher ist nicht verfügbar. Der aktive Entwurf kann weiterhin exportiert werden.',
    'L’archiviazione del dispositivo non è disponibile. Puoi comunque scaricare un backup della bozza attiva.',
    'Enhetslagring är inte tillgänglig. Du kan ändå ladda ner en säkerhetskopia av det aktiva utkastet.',
    'Pamięć urządzenia jest niedostępna. Nadal możesz pobrać kopię zapasową aktywnego szkicu.',
    'Cihaz depolaması kullanılamıyor. Yine de etkin taslağın yedeğini indirebilirsiniz.',
    'التخزين على الجهاز غير متوفر. لا يزال بإمكانك تنزيل نسخة احتياطية من المسودة النشطة.',
  ],
  active: [
    'Export active draft', 'Exporter le brouillon actif', 'Exportar borrador activo', 'Exportar rascunho ativo', 'Aktiven Entwurf exportieren',
    'Esporta bozza attiva', 'Exportera aktivt utkast', 'Eksportuj aktywny szkic', 'Etkin taslağı dışa aktar', 'تصدير المسودة النشطة',
  ],
} as const satisfies Record<string, Translation>;

export const collectionText = (locale: Locale, key: keyof typeof text) => translate(locale, text[key]);
