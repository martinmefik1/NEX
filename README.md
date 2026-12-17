# NEX 0.3

Независимый мессенджер. На данном этапе — адаптивная веб-оболочка с одним официальным каналом NEX (только чтение). Без демонстрационных чатов, фиктивных подписчиков и серверных функций.

- index.html — интерфейс
- styles.css — оформление, мобильная адаптация, темы
- app.js — навигация, поиск, копирование и настройки
- store.js — локальные предпочтения, удаление старых демо-данных
- news.js — официальный канал и публичные новости (редактируются в коде до подключения авторизованного API)
- sw.js и manifest.webmanifest — PWA

Публикация: GitHub Pages, main / root. Проверка локально: python -m http.server 8000. Регистрация, доставка сообщений, push и защищённая панель публикаций будут реализованы отдельно. Включение уведомлений пока сохраняет только предпочтение.


### Backend
Supabase project NEX: authentication (email/password, PKCE), profiles, direct messages protected by RLS, Realtime with polling fallback. Set Authentication → URL Configuration Site URL and Redirect URLs to https://martinmefik1.github.io/NEX/ and configure custom SMTP for public signup. No service role key in client. Pinned browser SDK 2.120.1 via jsDelivr. No end-to-end encryption yet. Official channel remains static. Beta: latest 300 messages for chat list, 100 per conversation, no pagination yet.

### 0.4
New brand icon and separate registration/login. Official account badge is read from protected `nex_profiles.is_official` (admin-only writes); profile bios and other profile details are available. Owner account is not pre-created; it must be registered and assigned official status by an administrator.
