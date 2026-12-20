const banner=document.getElementById('cookies'),sheet=document.getElementById('terms');
const choice='nex.storage.choice.1';
function existing(){try{return localStorage.getItem(choice)}catch{return null}}
const offer=`<h2>Оферта NEX</h2><p class="legal-draft">Проект условий бесплатной версии от 20 декабря 2026 года. Реквизиты владельца и окончательные условия будут добавлены перед вступлением оферты в силу. Этот проект не требует акцепта.</p>
<h3>Сервис</h3><p>NEX позволяет зарегистрированным пользователям обмениваться сообщениями и вложениями, создавать группы и каналы, вести профиль. За эти функции в текущей версии плата не взимается. Расходы на доступ в интернет оплачивает пользователь своему оператору.</p>
<h3>Аккаунт</h3><p>Пользователь выбирает уникальный ID, указывает свою почту и самостоятельно защищает пароль и резервные коды. Запрещены выдача себя за другого человека, спам, обман и попытки получить доступ к чужим аккаунтам.</p>
<h3>Материалы</h3><p>Загружайте только материалы, которыми вправе делиться. Права остаются у правообладателей. Для работы NEX потребуется разрешение хранить и показывать материалы выбранным получателям. Профиль, посты и активные истории видны вошедшим пользователям NEX. История доступна 24 часа. Собеседник может сохранить или переслать сообщения.</p>
<h3>Доступ и изменения</h3><p>Возможны перерывы на обслуживание. Сохраняйте копии важных файлов. Удаление чата у себя не удаляет копии у других участников. Об изменениях условий и порядке их принятия сообщим в официальном канале до их применения.</p>`;
const cookieText=`<h2>Cookie и данные сайта</h2>
<p>NEX использует хранилище браузера для сеанса входа, настроек оформления, уведомлений и вашего выбора на этом устройстве. Сервис-воркер сохраняет файлы интерфейса для повторного открытия.</p>
<p>Для входа и обмена сообщениями NEX обращается к Supabase. Страницы размещены в GitHub Pages, часть библиотек загружается с jsDelivr. Запросы к этим сервисам передают технические данные соединения.</p>
<p>В NEX нет рекламных трекеров. Разрешение на камеру, микрофон и уведомления браузер спрашивает отдельно. Если разрешить запоминание, NEX сохранит выбор микрофона или камеры для следующего запуска. При выборе «Только необходимые» режим записи сбрасывается между сеансами.</p>
<p>Изменить решение можно в настройках. Очистка данных сайта в браузере завершит сеанс на этом устройстве.</p>`;
function controls(){
 return '<div class="consent-buttons"><button data-consent="required">Только необходимые</button><button data-consent="prefs">Разрешить запоминание</button></div>'
}
function show(mode){
 sheet.innerHTML='<button data-legal="close" class="terms-close" aria-label="Закрыть">×</button>'+(mode==='cookies'?cookieText+controls():offer+'<button class="form-alt" data-legal="cookies">Cookie и данные сайта</button>');
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
banner.innerHTML='<strong>Cookie и данные сайта</strong><p>Для входа и настроек NEX хранит данные на устройстве. Можно также запомнить режим записи. <button data-legal="cookies">Подробнее</button></p>'+controls();
banner.hidden=!!existing();
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.legal){if(b.dataset.legal==='close')sheet.close();else show(b.dataset.legal)}
 if(b.dataset.consent){
  try{localStorage.setItem(choice,b.dataset.consent);if(b.dataset.consent!=='prefs')localStorage.removeItem('nex.mode')}catch{}
  sheet.close();banner.hidden=true
 }
});
