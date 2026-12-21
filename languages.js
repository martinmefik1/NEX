// Only UI labels are localized. Messages and profile fields stay in their original language.
export const languages={ru:'Русский',en:'English',es:'Español',de:'Deutsch',fr:'Français',tr:'Türkçe'};
const key='nex.language';
let selected='ru';
try{const stored=localStorage.getItem(key);if(Object.hasOwn(languages,stored))selected=stored}catch{}
export const language=()=>selected;
export const locale=()=>({ru:'ru-RU',en:'en-GB',es:'es-ES',de:'de-DE',fr:'fr-FR',tr:'tr-TR'})[selected];
const labels=`Чаты|Chats|Chats|Chats|Discussions|Sohbetler
Все чаты|All chats|Todos|Alle Chats|Toutes|Tümü
Группы|Groups|Grupos|Gruppen|Groupes|Gruplar
Каналы|Channels|Canales|Kanäle|Chaînes|Kanallar
Язык|Language|Idioma|Sprache|Langue|Dil
Язык меняется только на этом устройстве. Тексты сообщений сохраняются в оригинале.|Only this device uses this language. Messages stay in their original language.|El idioma solo cambia en este dispositivo. Los mensajes conservan su idioma original.|Die Sprache gilt nur für dieses Gerät. Nachrichten bleiben im Original.|La langue change uniquement sur cet appareil. Les messages restent dans leur langue d’origine.|Dil yalnızca bu cihazda değişir. Mesajlar orijinal dilinde kalır.
Поиск чатов, имени или @ID|Search chats, names or @ID|Buscar chats, nombres o @ID|Chats, Namen oder @ID suchen|Rechercher un nom, un chat ou un @ID|Sohbet, ad veya @ID ara
Ничего не найдено|No results|Sin resultados|Keine Treffer|Aucun résultat|Sonuç yok
Настройки|Settings|Ajustes|Einstellungen|Réglages|Ayarlar
Изменить профиль|Edit profile|Editar perfil|Profil bearbeiten|Modifier le profil|Profili düzenle
Темы и фон чата|Themes and wallpaper|Temas y fondos|Design und Hintergrund|Thèmes et fonds|Temalar ve arka plan
Уведомления и звуки|Notifications and sounds|Notificaciones y sonidos|Mitteilungen und Töne|Notifications et sons|Bildirimler ve sesler
Папки с чатами|Chat folders|Carpetas de chats|Chatordner|Dossiers de discussion|Sohbet klasörleri
Вход и безопасность|Sign-in and security|Acceso y seguridad|Anmeldung und Sicherheit|Connexion et sécurité|Giriş ve güvenlik
Пароль, 2FA и восстановление|Password, 2FA and recovery|Contraseña, 2FA y recuperación|Passwort, 2FA und Wiederherstellung|Mot de passe, 2FA et récupération|Parola, 2FA ve kurtarma
Устройства и QR-код|Devices and QR code|Dispositivos y código QR|Geräte und QR-Code|Appareils et code QR|Cihazlar ve QR kodu
Приложение|App|Aplicación|App|Application|Uygulama
Данные и память|Data and storage|Datos y almacenamiento|Daten und Speicher|Données et stockage|Veri ve depolama
Официальный канал|Official channel|Canal oficial|Offizieller Kanal|Chaîne officielle|Resmî kanal
Выйти из аккаунта|Sign out|Cerrar sesión|Abmelden|Se déconnecter|Çıkış yap
Оферта|Terms|Condiciones|Bedingungen|Conditions|Koşullar
Cookie и данные сайта|Cookies and site data|Cookies y datos del sitio|Cookies und Websitedaten|Cookies et données du site|Çerezler ve site verileri
Оформление|Appearance|Apariencia|Darstellung|Apparence|Görünüm
Тема|Theme|Tema|Design|Thème|Tema
Как на устройстве|System default|Del sistema|Wie das System|Comme le système|Sistem ayarı
Светлая|Light|Claro|Hell|Clair|Açık
Тёмная|Dark|Oscuro|Dunkel|Sombre|Koyu
Полночь|Midnight|Medianoche|Mitternacht|Minuit|Gece yarısı
Хвойная|Pine|Pino|Kiefer|Pin|Çam
Латте|Latte|Café con leche|Latte|Café crème|Latte
Сирень|Lilac|Lila|Flieder|Lilas|Leylak
Графит|Graphite|Grafito|Graphit|Graphite|Grafit
Бордо|Burgundy|Burdeos|Bordeaux|Bordeaux|Bordo
Глубина|Deep sea|Mar profundo|Tiefsee|Abysses|Derin deniz
Мята|Mint|Menta|Minze|Menthe|Nane
Рассвет|Dawn|Amanecer|Morgenrot|Aube|Şafak
Бумага|Paper|Papel|Papier|Papier|Kağıt
Цвет акцента|Accent color|Color de acento|Akzentfarbe|Couleur d’accent|Vurgu rengi
Свой цвет акцента|Custom accent|Acento personalizado|Eigene Akzentfarbe|Accent personnalisé|Özel vurgu rengi
Привет! 👋|Hi! 👋|¡Hola! 👋|Hallo! 👋|Salut ! 👋|Merhaba! 👋
На связи в NEX|Online in NEX|En línea en NEX|Online in NEX|En ligne sur NEX|NEX’te çevrim içi
Фон переписки|Chat background|Fondo de chat|Chathintergrund|Fond du chat|Sohbet arka planı
Выбрать своё фото|Use my photo|Usar mi foto|Eigenes Foto|Choisir ma photo|Fotoğrafımı seç
Точки|Dots|Puntos|Punkte|Points|Noktalar
Чистый|Plain|Liso|Einfarbig|Uni|Düz
Сетка|Grid|Cuadrícula|Raster|Grille|Izgara
Северное сияние|Aurora|Aurora|Polarlicht|Aurore|Kuzey ışıkları
Океан|Ocean|Océano|Ozean|Océan|Okyanus
Закат|Sunset|Atardecer|Abendrot|Crépuscule|Gün batımı
Волны|Waves|Olas|Wellen|Vagues|Dalgalar
Космос|Space|Espacio|Weltall|Espace|Uzay
Размер сообщений|Text size|Tamaño del texto|Textgröße|Taille du texte|Yazı boyutu
Оформление сохраняется на этом устройстве.|Appearance is saved on this device.|La apariencia se guarda en este dispositivo.|Das Design wird auf diesem Gerät gespeichert.|L’apparence est enregistrée sur cet appareil.|Görünüm bu cihaza kaydedilir.
Выберите вкладки, которые будут видны в списке чатов.|Choose the tabs you want in your chat list.|Elige las pestañas de tus chats.|Wähle die Tabs in deiner Chatliste.|Sélectionnez les onglets de votre liste de discussions.|Sohbet listenizdeki sekmeleri seçin.
Закрыть|Close|Cerrar|Schließen|Fermer|Kapat
Назад|Back|Atrás|Zurück|Retour|Geri
К чатам|Back to chats|Volver a los chats|Zurück zu Chats|Retour aux discussions|Sohbetlere dön
Отмена|Cancel|Cancelar|Abbrechen|Annuler|İptal
Повторить|Retry|Reintentar|Erneut versuchen|Réessayer|Tekrar dene
Сохранить|Save|Guardar|Speichern|Enregistrer|Kaydet
Удалить|Delete|Eliminar|Löschen|Supprimer|Sil
Изменить|Edit|Editar|Ändern|Modifier|Düzenle
Написать|Message|Escribir|Schreiben|Écrire|Mesaj
Ссылка|Link|Enlace|Link|Lien|Bağlantı
Поделиться|Share|Compartir|Teilen|Partager|Paylaş
QR-код|QR code|Código QR|QR-Code|Code QR|QR kodu
Профиль|Profile|Perfil|Profil|Profil|Profil
Мой профиль|My profile|Mi perfil|Mein Profil|Mon profil|Profilim
Редактировать профиль|Edit profile|Editar perfil|Profil bearbeiten|Modifier le profil|Profili düzenle
Официальный аккаунт NEX|Official NEX account|Cuenta oficial de NEX|Offizielles NEX-Konto|Compte officiel NEX|Resmî NEX hesabı
Уникальный @ID|Unique @ID|@ID único|Eindeutige @ID|@ID unique|Benzersiz @ID
По этому ID вас найдут в поиске. Используйте от 3 до 24 латинских букв, цифр или знаков подчёркивания.|Use 3–24 Latin letters, digits or underscores. Others can find you by this ID.|Usa de 3 a 24 letras latinas, números o guiones bajos. Pueden buscarte por este ID.|3–24 lateinische Buchstaben, Ziffern oder Unterstriche. Andere finden dich über diese ID.|3 à 24 lettres latines, chiffres ou traits de soulignement. Cet ID permet de vous retrouver.|3–24 Latin harfi, rakam veya alt çizgi kullanın. Diğerleri sizi bu kimlikle bulabilir.
Цвет профиля|Profile color|Color del perfil|Profilfarbe|Couleur du profil|Profil rengi
Свой цвет|Custom color|Personalizado|Eigene Farbe|Personnalisée|Özel renk
Имя|Name|Nombre|Name|Nom|Ad
Статус|Status|Estado|Status|Statut|Durum
На связи|Available|Disponible|Erreichbar|Disponible|Müsait
На работе|At work|Trabajando|Bei der Arbeit|Au travail|İşte
За рулём|Driving|Conduciendo|Am Steuer|Au volant|Arabada
На учёбе|Studying|Estudiando|Beim Lernen|En cours|Derste
В наушниках|Headphones on|Con auriculares|Mit Kopfhörern|Écouteurs en place|Kulaklık takılı
Отвечу позже|I’ll reply later|Respondo luego|Antworte später|Je répondrai plus tard|Sonra yanıtlarım
Не беспокоить|Do not disturb|No molestar|Nicht stören|Ne pas déranger|Rahatsız etmeyin
В отпуске|On vacation|De vacaciones|Im Urlaub|En vacances|Tatilde
Без статуса|Clear status|Sin estado|Kein Status|Sans statut|Durumu kaldır
О себе|About|Acerca de mí|Über mich|À propos|Hakkımda
Расскажите о себе|About you|Cuéntanos sobre ti|Über dich|Parlez de vous|Kendinizi tanıtın
Город|City|Ciudad|Stadt|Ville|Şehir
Чем занимаюсь|Occupation|Ocupación|Tätigkeit|Activité|Meslek
Сайт|Website|Sitio web|Website|Site web|Web sitesi
Контактный номер|Contact number|Teléfono de contacto|Telefonnummer|Téléphone de contact|İletişim numarası
Показывать номер|Show number|Mostrar número|Nummer anzeigen|Afficher le numéro|Numarayı göster
Если включить, номер увидят все пользователи NEX в профиле и карточках контакта. Для входа он не используется.|When enabled, all NEX users can see your number in your profile and contact cards. It isn’t used to sign in.|Si lo activas, todos verán tu número en el perfil y las tarjetas de contacto. No sirve para iniciar sesión.|Wenn aktiviert, sehen alle NEX-Nutzer deine Nummer im Profil und auf Kontaktkarten. Sie dient nicht zur Anmeldung.|Si activé, tous les utilisateurs NEX voient le numéro dans le profil et les fiches de contact. Il ne sert pas à se connecter.|Açarsanız tüm NEX kullanıcıları numaranızı profilde ve kişi kartlarında görür. Giriş için kullanılmaz.
Сохранить профиль|Save profile|Guardar perfil|Profil speichern|Enregistrer le profil|Profili kaydet
Выбрать фото|Choose photo|Elegir foto|Foto auswählen|Choisir une photo|Fotoğraf seç
Удалить фото|Remove photo|Eliminar foto|Foto entfernen|Supprimer la photo|Fotoğrafı sil
Скопировать @ID|Copy @ID|Copiar @ID|@ID kopieren|Copier l’@ID|@ID kopyala
Почта видна только вам|Only you can see your email|Solo tú ves tu correo|Nur du siehst deine E-Mail|Vous seul voyez votre e-mail|E-postanızı sadece siz görebilirsiniz
Публикации|Posts|Publicaciones|Beiträge|Publications|Gönderiler
Истории|Stories|Historias|Storys|Stories|Hikâyeler
Публикаций пока нет|No posts yet|Aún no hay publicaciones|Noch keine Beiträge|Aucune publication|Henüz gönderi yok
＋ Пост|＋ Post|＋ Publicación|＋ Beitrag|＋ Publication|＋ Gönderi
＋ История|＋ Story|＋ Historia|＋ Story|＋ Story|＋ Hikâye
Новая история|New story|Nueva historia|Neue Story|Nouvelle story|Yeni hikâye
История|Story|Historia|Story|Story|Hikâye
Новый пост|New post|Nueva publicación|Neuer Beitrag|Nouvelle publication|Yeni gönderi
Что нового?|What’s new?|¿Qué hay de nuevo?|Was gibt’s Neues?|Quoi de neuf ?|Ne haber?
Текст|Text|Texto|Text|Texte|Metin
Опубликовать|Publish|Publicar|Veröffentlichen|Publier|Yayınla
Показать ещё|Show more|Mostrar más|Mehr anzeigen|Voir plus|Daha fazla
В профиль|View profile|Ver perfil|Zum Profil|Voir le profil|Profili görüntüle
Дальше|Next|Siguiente|Weiter|Suivant|İleri
Видна всем в NEX в течение 24 часов.|Visible to everyone in NEX for 24 hours.|Visible para todos en NEX durante 24 horas.|Für alle in NEX 24 Stunden sichtbar.|Visible par tous sur NEX pendant 24 heures.|NEX’te herkes 24 saat görebilir.
Появится в профиле для всех пользователей NEX.|All NEX users will see it on your profile.|Todos los usuarios de NEX lo verán en tu perfil.|Alle NEX-Nutzer sehen das in deinem Profil.|Tous les utilisateurs NEX pourront voir ce contenu sur votre profil.|Tüm NEX kullanıcıları profilinizde görebilir.
Устройства|Devices|Dispositivos|Geräte|Appareils|Cihazlar
Текущее устройство|This device|Este dispositivo|Dieses Gerät|Cet appareil|Bu cihaz
На компьютере откройте вход по QR-коду. Сканируйте код только со своего компьютера. После сканирования введите пароль на ПК.|Open QR login on your own computer. Scan the code, then enter your password on the computer.|Abre el acceso QR en tu propio ordenador. Escanea el código e introduce la contraseña en el ordenador.|Öffne die QR-Anmeldung auf deinem eigenen Computer. Scanne den Code und gib dort dein Passwort ein.|Sur votre propre ordinateur, ouvrez la connexion par QR. Scannez le code, puis entrez votre mot de passe sur l’ordinateur.|Kendi bilgisayarınızda QR ile girişi açın. Kodu tarayın ve parolayı bilgisayarda girin.
Сканировать QR-код|Scan QR code|Escanear código QR|QR-Code scannen|Scanner un code QR|QR kodu tara
Защита аккаунта|Account security|Seguridad de la cuenta|Kontosicherheit|Sécurité du compte|Hesap güvenliği
Завершить другие сеансы|End other sessions|Cerrar otras sesiones|Andere Sitzungen beenden|Fermer les autres sessions|Diğer oturumları kapat
Безопасность|Security|Seguridad|Sicherheit|Sécurité|Güvenlik
Двухфакторная аутентификация|Two-factor authentication|Autenticación de dos factores|Zwei-Faktor-Authentifizierung|Authentification à deux facteurs|İki adımlı doğrulama
Коды восстановления|Recovery codes|Códigos de recuperación|Wiederherstellungscodes|Codes de récupération|Kurtarma kodları
Изменить пароль|Change password|Cambiar contraseña|Passwort ändern|Changer le mot de passe|Parolayı değiştir
Код подтверждения|Verification code|Código de verificación|Bestätigungscode|Code de vérification|Doğrulama kodu
Добро пожаловать в NEX|Welcome to NEX|Te damos la bienvenida a NEX|Willkommen bei NEX|Bienvenue sur NEX|NEX’e hoş geldiniz
Создайте аккаунт, чтобы найти друзей и начать общаться.|Create an account to find friends and start chatting.|Crea una cuenta para encontrar amigos y chatear.|Erstelle ein Konto, um Freunde zu finden und zu chatten.|Créez un compte pour retrouver vos amis et discuter.|Arkadaşlarınızı bulup sohbet etmek için hesap oluşturun.
Зарегистрироваться|Sign up|Registrarse|Registrieren|S’inscrire|Kaydol
Войти|Sign in|Iniciar sesión|Anmelden|Se connecter|Giriş yap
Вход по QR-коду|Sign in with QR code|Acceder con QR|Mit QR-Code anmelden|Connexion par code QR|QR koduyla giriş
Создать аккаунт|Create account|Crear cuenta|Konto erstellen|Créer un compte|Hesap oluştur
Войти в NEX|Sign in to NEX|Entrar en NEX|Bei NEX anmelden|Se connecter à NEX|NEX’e giriş yap
Бесплатная регистрация ·|Free registration ·|Registro gratuito ·|Kostenlose Registrierung ·|Inscription gratuite ·|Ücretsiz kayıt ·
Проект оферты|Draft terms|Borrador de condiciones|Entwurf der Bedingungen|Projet de conditions|Taslak koşullar
Как вас зовут|Your name|Tu nombre|Dein Name|Votre nom|Adınız
Введите почту и пароль своего аккаунта.|Enter your email and password.|Escribe tu correo y contraseña.|E-Mail und Passwort eingeben.|Entrez votre e-mail et votre mot de passe.|E-postanızı ve parolanızı girin.
Электронная почта|Email|Correo electrónico|E-Mail|E-mail|E-posta
Пароль|Password|Contraseña|Passwort|Mot de passe|Parola
Повторите пароль|Repeat password|Repite la contraseña|Passwort wiederholen|Confirmez le mot de passe|Parolayı tekrarlayın
Забыли пароль?|Forgot password?|¿Olvidaste la contraseña?|Passwort vergessen?|Mot de passe oublié ?|Parolanızı mı unuttunuz?
Уже есть аккаунт? Войти|Have an account? Sign in|¿Tienes cuenta? Inicia sesión|Schon registriert? Anmelden|Déjà inscrit ? Se connecter|Hesabınız var mı? Giriş yapın
Восстановление пароля|Password recovery|Recuperar contraseña|Passwort zurücksetzen|Récupération du mot de passe|Parola kurtarma
Вернуться ко входу|Back to sign-in|Volver al inicio de sesión|Zurück zur Anmeldung|Retour à la connexion|Girişe dön
Новый чат|New chat|Nuevo chat|Neuer Chat|Nouvelle discussion|Yeni sohbet
Новая группа|New group|Nuevo grupo|Neue Gruppe|Nouveau groupe|Yeni grup
Новый канал|New channel|Nuevo canal|Neuer Kanal|Nouvelle chaîne|Yeni kanal
Создать канал|Create channel|Crear canal|Kanal erstellen|Créer une chaîne|Kanal oluştur
Создать группу|Create group|Crear grupo|Gruppe erstellen|Créer un groupe|Grup oluştur
Название|Name|Nombre|Name|Nom|Ad
Добавить по @ID|Add by @ID|Añadir por @ID|Per @ID hinzufügen|Ajouter par @ID|@ID ile ekle
Недавние чаты|Recent chats|Chats recientes|Letzte Chats|Discussions récentes|Son sohbetler
Создать|Create|Crear|Erstellen|Créer|Oluştur
Публиковать сообщения сможет создатель.|Only the creator can post.|Solo el creador puede publicar.|Nur der Ersteller kann posten.|Seul le créateur pourra publier.|Yalnızca kurucu paylaşım yapabilir.
Участники смогут общаться друг с другом.|Members can chat with each other.|Los miembros podrán chatear.|Mitglieder können miteinander chatten.|Les membres pourront discuter entre eux.|Üyeler birbirleriyle sohbet edebilir.
О канале|About the channel|Acerca del canal|Über den Kanal|À propos de la chaîne|Kanal hakkında
Информация о канале|Channel information|Información del canal|Kanalinfo|Infos de la chaîne|Kanal bilgileri
Официальные новости, обновления и анонсы мессенджера.|Official news, updates and announcements.|Noticias, actualizaciones y anuncios oficiales.|Offizielle Neuigkeiten, Updates und Ankündigungen.|Actualités, mises à jour et annonces officielles.|Resmî haberler, güncellemeler ve duyurular.
Поиск по каналу|Search channel|Buscar en el canal|Im Kanal suchen|Rechercher dans la chaîne|Kanalda ara
Новая публикация|New post|Nueva publicación|Neuer Beitrag|Nouvelle publication|Yeni gönderi
Уведомления|Notifications|Notificaciones|Mitteilungen|Notifications|Bildirimler
Выключить уведомления|Mute notifications|Silenciar notificaciones|Stummschalten|Désactiver les notifications|Bildirimleri kapat
Включить уведомления|Enable notifications|Activar notificaciones|Benachrichtigungen aktivieren|Activer les notifications|Bildirimleri aç
Звук сообщений|Message sound|Sonido de mensajes|Nachrichtenton|Son des messages|Mesaj sesi
Мягкий сигнал нового сообщения|Soft sound for new messages|Sonido suave para mensajes nuevos|Leiser Ton für neue Nachrichten|Son doux pour les nouveaux messages|Yeni mesajlarda hafif ses
Всплывающие уведомления|In-app alerts|Avisos en la aplicación|Pop-up-Meldungen|Bannières|Uygulama içi bildirimler
Показывать уведомление в NEX|Show alerts in NEX|Mostrar avisos en NEX|In NEX anzeigen|Afficher dans NEX|NEX’te göster
Предпросмотр сообщений|Message previews|Vista previa|Nachrichtenvorschau|Aperçu des messages|Mesaj önizlemesi
Имя отправителя и текст|Sender and message|Remitente y texto|Absender und Text|Expéditeur et texte|Gönderen ve mesaj
Локальные данные сайта|Local site data|Datos locales|Lokale Daten|Données locales|Yerel site verileri
Очистить кэш NEX|Clear NEX cache|Borrar caché de NEX|NEX-Cache leeren|Vider le cache NEX|NEX önbelleğini temizle
Личная переписка · доступ только участникам|Private chat · members only|Chat privado · solo participantes|Privater Chat · nur Teilnehmer|Discussion privée · membres uniquement|Özel sohbet · sadece katılımcılar
Групповая переписка|Group chat|Chat de grupo|Gruppenchat|Discussion de groupe|Grup sohbeti
Канал · публикации создателя|Channel · creator posts|Canal · publicaciones del creador|Kanal · Beiträge des Erstellers|Chaîne · posts du créateur|Kanal · kurucu gönderileri
в сети|online|en línea|online|en ligne|çevrim içi
был(а)|last seen|última vez|zuletzt online|dernière connexion|son görülme
только что|just now|ahora mismo|gerade eben|à l’instant|şimdi
записывает кружок|recording a video note|grabando un videomensaje|nimmt Videonachricht auf|enregistre une vidéo|video mesaj kaydediyor
печатает|typing|escribiendo|schreibt|écrit|yazıyor
выбирает стикер|choosing a sticker|eligiendo un sticker|wählt einen Sticker|choisit un autocollant|çıkartma seçiyor
отправляет файл|sending a file|enviando archivo|sendet eine Datei|envoie un fichier|dosya gönderiyor
отправляет фото|sending a photo|enviando foto|sendet ein Foto|envoie une photo|fotoğraf gönderiyor
записывает голосовое|recording audio|grabando audio|nimmt Audio auf|enregistre un vocal|ses kaydediyor
Сообщение|Message|Mensaje|Nachricht|Message|Mesaj
Ответ|Reply|Respuesta|Antwort|Réponse|Yanıt
Ответить|Reply|Responder|Antworten|Répondre|Yanıtla
Копировать|Copy|Copiar|Kopieren|Copier|Kopyala
Скопировать|Copy|Copiar|Kopieren|Copier|Kopyala
Переслать|Forward|Reenviar|Weiterleiten|Transférer|İlet
Закрепить|Pin|Fijar|Anheften|Épingler|Sabitle
Открепить|Unpin|Desfijar|Lösen|Désépingler|Sabitlemeyi kaldır
Закреплённое сообщение|Pinned message|Mensaje fijado|Angeheftete Nachricht|Message épinglé|Sabitlenmiş mesaj
Пометить как новое|Mark unread|Marcar como nuevo|Als ungelesen markieren|Marquer comme non lu|Okunmadı işaretle
Снять отметку|Unmark|Desmarcar|Markierung entfernen|Enlever la marque|İşareti kaldır
Удалить сообщение?|Delete message?|¿Eliminar el mensaje?|Nachricht löschen?|Supprimer le message ?|Mesaj silinsin mi?
Сообщение исчезнет у всех участников.|This removes it for everyone.|Se eliminará para todos.|Wird für alle gelöscht.|Ce message sera supprimé pour tous.|Mesaj herkesten silinir.
Отправить|Send|Enviar|Senden|Envoyer|Gönder
Фото или файл|Photo or file|Foto o archivo|Foto oder Datei|Photo ou fichier|Fotoğraf veya dosya
Стикеры|Stickers|Stickers|Sticker|Autocollants|Çıkartmalar
Прикрепить|Attach|Adjuntar|Anhängen|Joindre|Ekle
Галерея|Gallery|Galería|Galerie|Galerie|Galeri
Только выбранные фото|Selected photos only|Solo las fotos elegidas|Nur ausgewählte Fotos|Seulement les photos choisies|Sadece seçilen fotoğraflar
Камера|Camera|Cámara|Kamera|Appareil photo|Kamera
Сделать снимок в NEX|Take a photo in NEX|Hacer foto en NEX|In NEX fotografieren|Prendre une photo dans NEX|NEX’te fotoğraf çek
Файл|File|Archivo|Datei|Fichier|Dosya
Документ или видео до 50 МБ|Document or video up to 50 MB|Documento o vídeo de hasta 50 MB|Dokument oder Video bis 50 MB|Document ou vidéo de 50 Mo maximum|50 MB’a kadar belge veya video
Записать видео|Record video|Grabar vídeo|Video aufnehmen|Filmer|Video kaydet
До 60 секунд|Up to 60 seconds|Hasta 60 segundos|Bis zu 60 Sekunden|Jusqu’à 60 secondes|60 saniyeye kadar
Добавить в историю|Add to story|Añadir a historia|Zur Story hinzufügen|Ajouter à la story|Hikâyeye ekle
Добавить фото|Add photo|Añadir foto|Foto hinzufügen|Ajouter une photo|Fotoğraf ekle
Фото или видео|Photo or video|Foto o vídeo|Foto oder Video|Photo ou vidéo|Fotoğraf veya video
Камера и галерея|Camera and gallery|Cámara y galería|Kamera und Galerie|Appareil photo et galerie|Kamera ve galeri
Камера и галерея · видео до 60 секунд|Camera and gallery · video up to 60s|Cámara y galería · vídeo hasta 60 s|Kamera und Galerie · Video bis 60 s|Caméra et galerie · vidéo jusqu’à 60 s|Kamera ve galeri · 60 saniyeye kadar video
Нажмите «Галерея» и выберите фото. NEX получит доступ только к тем файлам, которые вы выберете.|Tap Gallery to choose a photo. NEX can only access the files you select.|Toca Galería para elegir una foto. NEX solo accede a los archivos que elijas.|Tippe auf Galerie, um ein Foto auszuwählen. NEX erhält nur Zugriff auf gewählte Dateien.|Choisissez une photo dans Galerie. NEX accède uniquement aux fichiers sélectionnés.|Galeri’ye dokunup fotoğraf seçin. NEX yalnızca seçtiğiniz dosyalara erişebilir.
Заменить|Replace|Reemplazar|Ersetzen|Remplacer|Değiştir
Выбрать|Choose|Elegir|Auswählen|Choisir|Seç
Предпросмотр|Preview|Vista previa|Vorschau|Aperçu|Önizleme
Убрать вложение|Remove attachment|Quitar adjunto|Anhang entfernen|Retirer la pièce jointe|Eki kaldır
Видеоистория|Video story|Historia de vídeo|Video-Story|Story vidéo|Video hikâye
Снять фото|Take photo|Tomar foto|Foto aufnehmen|Prendre une photo|Fotoğraf çek
Сменить камеру|Flip camera|Cambiar cámara|Kamera wechseln|Changer de caméra|Kamerayı değiştir
Запись кружка|Recording video note|Grabando videomensaje|Videonachricht aufnehmen|Enregistrement vidéo|Video mesaj kaydediliyor
Видеокружок|Video note|Videomensaje|Videonachricht|Note vidéo|Video mesaj
Удерживайте для записи кружка|Hold to record a video note|Mantén pulsado para grabar vídeo|Für Video gedrückt halten|Maintenez pour filmer|Video mesaj için basılı tutun
Удерживайте для записи голоса|Hold to record audio|Mantén pulsado para grabar audio|Für Audio gedrückt halten|Maintenez pour enregistrer la voix|Ses için basılı tutun
↑ Закрепить|↑ Lock|↑ Bloquear|↑ Sperren|↑ Verrouiller|↑ Kilitle
Запись закреплена|Recording locked|Grabación bloqueada|Aufnahme gesperrt|Enregistrement verrouillé|Kayıt kilitlendi
Остановить запись|Stop recording|Parar grabación|Aufnahme beenden|Arrêter l’enregistrement|Kaydı durdur
Отменить запись|Cancel recording|Cancelar grabación|Aufnahme abbrechen|Annuler l’enregistrement|Kaydı iptal et
Подробнее|Learn more|Más información|Details|En savoir plus|Ayrıntılar
Скачать PNG|Download PNG|Descargar PNG|PNG herunterladen|Télécharger le PNG|PNG indir
QR-код профиля|Profile QR code|Código QR del perfil|Profil-QR-Code|Code QR du profil|Profil QR kodu
Скачать|Download|Descargar|Herunterladen|Télécharger|İndir
Запоминать режим записи?|Remember the recording mode?|¿Recordar el modo de grabación?|Aufnahmemodus merken?|Mémoriser le mode d’enregistrement ?|Kayıt modu hatırlansın mı?
NEX хранит данные для входа и настроек. При следующем запуске оставить в чате последнюю выбранную кнопку — микрофон или камеру?|NEX stores sign-in data and settings. Keep the last recording button you used, microphone or camera, the next time you open a chat?|NEX guarda los datos de acceso y ajustes. ¿Recordar el último botón usado en el chat, micrófono o cámara?|NEX speichert Anmeldung und Einstellungen. Soll im Chat die letzte Taste für Mikrofon oder Kamera erhalten bleiben?|NEX enregistre la connexion et les réglages. Garder le dernier bouton utilisé dans la discussion, micro ou caméra ?|NEX giriş ve ayar verilerini saklar. Sohbette son kullandığınız mikrofon veya kamera düğmesi hatırlansın mı?
Нет, только необходимое|Only essential data|Solo lo esencial|Nur notwendige Daten|Données essentielles|Yalnızca gerekli veriler
Да, запомнить режим|Yes, remember|Sí, recordar|Ja, merken|Oui, retenir|Evet, hatırla
Синий|Blue|Azul|Blau|Bleu|Mavi
Фиолетовый|Violet|Violeta|Violett|Violet|Mor
Бирюзовый|Teal|Turquesa|Türkis|Turquoise|Turkuaz
Розовый|Pink|Rosa|Rosa|Rose|Pembe
Коралловый|Coral|Coral|Koralle|Corail|Mercan
Зелёный|Green|Verde|Grün|Vert|Yeşil
Янтарный|Amber|Ámbar|Bernstein|Ambre|Kehribar
Небесный|Sky|Cielo|Himmel|Ciel|Gök mavisi
Сливовый|Plum|Ciruela|Pflaume|Prune|Erik
Воспроизвести|Play|Reproducir|Abspielen|Lecture|Oynat
Вибрация|Vibration|Vibración|Vibration|Vibration|Titreşim
Короткая в чате, двойная вне чата|Short in this chat, double outside it|Corta en el chat y doble fuera|Kurz im Chat, doppelt außerhalb|Courte dans la discussion, double ailleurs|Sohbette kısa, diğer durumlarda çift
Проверить сигнал|Test alert|Probar aviso|Ton testen|Tester le son|Uyarıyı dene
Выбрать время|Choose time|Elegir hora|Uhrzeit wählen|Choisir une heure|Saat seç
Поиск в переписке|Search this chat|Buscar en el chat|Chat durchsuchen|Rechercher dans la discussion|Sohbette ara
Поиск сообщения|Find a message|Buscar mensaje|Nachricht suchen|Rechercher un message|Mesaj ara
Текст сообщения или подпись|Message or caption|Mensaje o pie de foto|Nachricht oder Bildtext|Message ou légende|Mesaj veya açıklama
Добавить подпись…|Add a caption…|Añadir un pie de foto…|Bildtext hinzufügen…|Ajouter une légende…|Açıklama ekle…
Скрыть фото и подпись|Hide photo and caption|Ocultar foto y texto|Foto und Bildtext verbergen|Masquer la photo et la légende|Fotoğrafı ve açıklamayı gizle
Показать сообщение|Reveal message|Mostrar mensaje|Nachricht anzeigen|Afficher le message|Mesajı göster
Отправка|Send options|Opciones de envío|Sendeoptionen|Options d’envoi|Gönderim seçenekleri
Скрыть и отправить|Send with blur|Enviar oculto|Verdeckt senden|Masquer et envoyer|Gizleyerek gönder
Отправить позже|Send later|Enviar más tarde|Später senden|Envoyer plus tard|Daha sonra gönder
Отправить сейчас|Send now|Enviar ahora|Jetzt senden|Envoyer maintenant|Şimdi gönder
Дата и время на устройстве|Local date and time|Fecha y hora local|Ortszeit und Datum|Date et heure locales|Yerel tarih ve saat
Скрыть под размытием|Hide with blur|Ocultar con desenfoque|Unscharf anzeigen|Masquer avec un flou|Bulanıklaştır
Сообщение отправится, даже если закрыть NEX.|Your message will be sent even if you close NEX.|El mensaje se enviará aunque cierres NEX.|Die Nachricht wird auch bei geschlossenem NEX gesendet.|Le message partira même si vous fermez NEX.|NEX kapalıyken de mesaj gönderilir.
Запланировать|Schedule|Programar|Planen|Programmer|Planla
Отложенные|Scheduled messages|Mensajes programados|Geplante Nachrichten|Messages programmés|Planlanan mesajlar
Отменить отправку|Cancel send|Cancelar envío|Versand abbrechen|Annuler l’envoi|Gönderimi iptal et
Обои профиля|Profile cover|Fondo de perfil|Profilbildhintergrund|Couverture du profil|Profil kapağı
Убрать|Remove|Quitar|Entfernen|Retirer|Kaldır
Ваша переписка|Shared in this chat|Contenido compartido|Geteilte Inhalte|Contenu partagé|Paylaşılanlar
Фото|Photos|Fotos|Fotos|Photos|Fotoğraflar
Голосовые|Voice notes|Audios|Sprachnachrichten|Vocaux|Sesliler
Кружки|Video notes|Videomensajes|Videonachrichten|Vidéos|Videolar
Файлы|Files|Archivos|Dateien|Fichiers|Dosyalar
Номера|Numbers|Números|Nummern|Numéros|Numaralar
Участники|Members|Miembros|Mitglieder|Membres|Üyeler
Здесь пока ничего нет|Nothing here yet|Todavía no hay nada|Noch nichts vorhanden|Rien pour le moment|Henüz bir şey yok
Имя или @ID|Name or @ID|Nombre o @ID|Name oder @ID|Nom ou @ID|İsim veya @ID
Моя история|My story|Mi historia|Meine Story|Ma story|Hikâyem
Добавить историю|Add story|Añadir historia|Story hinzufügen|Ajouter une story|Hikâye ekle
Фото группы|Group photo|Foto de grupo|Gruppenfoto|Photo du groupe|Grup fotoğrafı
Фото канала|Channel photo|Foto del canal|Kanalbild|Photo de la chaîne|Kanal fotoğrafı
Вкл. звук|Unmute|Activar|Ton ein|Activer|Sesi aç
Выкл. звук|Mute|Silenciar|Stumm|Muet|Sessiz
Поиск|Search|Buscar|Suche|Rechercher|Ara
Покинуть|Leave|Salir|Verlassen|Quitter|Ayrıl
Админ|Admin|Admin|Admin|Admin|Yönetici
Владелец|Owner|Propietario|Inhaber|Propriétaire|Sahip
Удалить группу|Delete group|Eliminar grupo|Gruppe löschen|Supprimer le groupe|Grubu sil
Удалить канал|Delete channel|Eliminar canal|Kanal löschen|Supprimer la chaîne|Kanalı sil
Назначить администратором|Make admin|Nombrar admin|Zum Admin machen|Nommer admin|Yönetici yap
Снять права администратора|Dismiss admin|Quitar permisos|Adminrechte entziehen|Retirer les droits|Yetkileri kaldır
Убрать участника|Remove member|Quitar miembro|Mitglied entfernen|Retirer le membre|Üyeyi çıkar
Добавить участников|Add members|Añadir miembros|Mitglieder hinzufügen|Ajouter des membres|Üye ekle
Пауза|Pause|Pausa|Pause|Pause|Duraklat`;
const dictionary=new Map(labels.split('\n').map(line=>{const parts=line.split('|');return [parts[0],parts]}));
const ids=Object.keys(languages);
export const t=value=>dictionary.get(value)?.[ids.indexOf(selected)]??value;

// The app replaces its panels dynamically. Update only known UI labels in newly mounted controls.
const surfaces=['.pulse-dialog>header strong','.shared-title','.room-tools button span','.role-badge','#new-story','.story-person:first-child [data-author]>span:last-child','button','label','legend','.modal-head h2','.gate-heading h1','.gate-copy','.auth-note','.form-field',
 '.settings-name','.settings-item small','.settings-group h3','.switch-row strong','.switch-row small','.device-card small',
 '.profile-detail small','.profile-details small','.color-section strong','.official-caption','.profile-act span',
 '.preview-bubble','.appearance-card h3','.wallpaper-choice small','.modal-text','.setting-row span','.own-email',
 '.media-sources b','.media-sources small','.media-picker p','.picker-head strong','.pick-cover b','.pick-cover small',
 '#cookies strong','#cookies p','#voice-tip','#float-hint','#private-note','#reply-bar b','#empty-search',
 '.channel-head small','.channel-intro p','.sidebar h1','.shell-head h1','#feed h3','.picker-title','[data-cmd] span'].join(',');
const original=new WeakMap(),attrs=['aria-label','placeholder','title'];
const exclude='.history-results,.history-detail,.shared-items a,.load-shared,.room-person .view-member,#outbox-list span,#private-messages,#real-chats,#room-chats,#people-results,.settings-person,.settings-avatar,.profile-name,.profile-status,.pick-person,.search-result,.contact-card,.post,.feed-post,.menu-name,.story-view,.story-tile,.clip-meta,.nex-notice,#terms,.person-avatar,.profile-avatar,.qr-profile code,[data-dest],[data-member],textarea,style,svg,script';
function translate(node,attr=''){
 const val=attr?node.getAttribute(attr):node.data;
 if(!val)return;
 let state=original.get(node);
 const raw=state?.[attr]?.display===val?state[attr].raw:val;
 const label=raw.trim();
 if(!dictionary.has(label))return;
 const display=raw.replace(label,t(label));
 if(!state){state=Object.create(null);original.set(node,state)}
 state[attr]={raw,display};
 if(val!==display){if(attr)node.setAttribute(attr,display);else node.data=display}
}
function scan(node){
 if(!node.isConnected)return;
 if(node.nodeType===3){
  if(node.parentElement?.matches(surfaces)&&!node.parentElement.closest(exclude))translate(node);
  return
 }
 if(node.nodeType!==1||node.closest(exclude))return;
 for(const el of [node,...node.querySelectorAll(surfaces+',[aria-label],[placeholder],[title]')]){
  if(el.closest(exclude))continue;
  for(const name of attrs)if(el.hasAttribute(name))translate(el,name);
  if(el.matches(surfaces))for(const child of el.childNodes)if(child.nodeType===3)translate(child)
 }
}
const watch=new MutationObserver(changes=>{
 for(const change of changes){
  if(change.type==='childList'){
   for(const node of change.addedNodes)scan(node)
  }else if(change.target.isConnected&&!change.target.closest(exclude))translate(change.target,change.attributeName)
 }
});
function apply(){
 watch.disconnect();document.documentElement.lang=selected;
 scan(document.body);
 if(selected!=='ru')watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:attrs});
 window.dispatchEvent(new Event('nex:language'))
}
export function chooseLanguage(code){
 if(!Object.hasOwn(languages,code))return;
 selected=code;try{localStorage.setItem(key,code)}catch{}
 apply()
}
document.documentElement.lang=selected;
if(selected!=='ru')apply();

