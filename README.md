## Отправка писем с сайта

Сайт отправляет записки через веб-приложение Google Apps Script. В `.env.production` нужен **deployment URL** вида `https://script.google.com/macros/s/AKfycb…/exec`, а не `script ID` из адреса редактора. Сейчас рабочий адрес — `https://script.google.com/macros/s/AKfycbxUhqnS9DsQXKGOpzqz5sMj3OrazGR0oamSSPRhOGMZ0MgPTLWyu1hQiN8JnQWQoqlQDQ/exec`.

После изменений `gas/Code.gs` нужно в редакторе скрипта сделать **Развёртывания → изменить → Версия: новая версия → Развернуть**. Просто сохранить код достаточно только для тестов внутри редактора: сайт продолжает вызывать ту версию, которая привязана к deployment URL. Проверять ответ можно запросом `POST` с телом `{"issue":"token"}`: ожидается `HTTP 200` и JSON с полем `token`.

`FORM_SECRET` создаётся скриптом при первом запуске. С одного браузера можно отправить не больше пяти писем за московские сутки.

## Бот выпуска

GitVerse Action `.gitverse/workflows/telegram-poll.yml` каждые 15 минут проверяет Telegram. Если редактор прислал PDF, Action записывает `public/data/issue.pdf`, коммитит его в `main` репозитория `probuzhdenie/probuzhdenie` и заново публикует `https://probuzhdenie.gitverse.site`. Пока новых сообщений нет, сборка не запускается.

Для этого в настройках репозитория GitVerse нужны секрет `TELEGRAM_BOT_TOKEN`, секрет `TELEGRAM_EDITOR_CODE` и переменная `TELEGRAM_ALLOWED_CHAT_IDS`. Пока токена бота нет, Action завершается без записи и без сборки.

Выпуск отправляется как файл PDF, не как фото. Размер не больше 20 МБ. Новый файл заменяет `public/data/issue.pdf`.

Отдельный процесс `bot/index.js` по-прежнему пишет через GitHub API. По умолчанию это `probuzhdenie/probuzhdenie.github.io`, ветка `main`. Другой репозиторий задаётся переменной `GITHUB_REPO`.

Бот отвечает, когда PDF записан. Перед записью он поворачивает отсканированную страницу по тексту. Свёрстанный выпуск, где текст уже нарисован прямо, он оставляет как есть. Сайт рисует файл уже без этой проверки.
