## Отправка писем с сайта

Сайт отправляет записки через веб-приложение Google Apps Script. В `.env.production` нужен **deployment URL** вида `https://script.google.com/macros/s/AKfycb…/exec`, а не `script ID` из адреса редактора. Сейчас рабочий адрес — `https://script.google.com/macros/s/AKfycbxUhqnS9DsQXKGOpzqz5sMj3OrazGR0oamSSPRhOGMZ0MgPTLWyu1hQiN8JnQWQoqlQDQ/exec`.

После изменений `gas/Code.gs` нужно в редакторе скрипта сделать **Развёртывания → изменить → Версия: новая версия → Развернуть**. Просто сохранить код достаточно только для тестов внутри редактора: сайт продолжает вызывать ту версию, которая привязана к deployment URL. Проверять ответ можно запросом `POST` с телом `{"issue":"token"}`: ожидается `HTTP 200` и JSON с полем `token`.

`FORM_SECRET` создаётся скриптом при первом запуске. С одного браузера можно отправить не больше пяти писем за московские сутки.

## Бот выпуска

GitHub Action `.github/workflows/telegram-poll.yml` в репозитории `probuzhdenie/probuzhdenie.github.io` каждые 15 минут проверяет Telegram. Облачный раннер GitVerse до `api.telegram.org` не достучится, поэтому опрос остаётся на GitHub. Если редактор прислал PDF, Action записывает `public/data/issue.pdf`, кладёт файл и `bot/state.json` в `main` репозитория `probuzhdenie/probuzhdenie` на GitVerse, и GitVerse заново публикует `https://probuzhdenie.gitverse.site`. Тот же коммит обновляет `probuzhdenie.github.io`. Пока новых сообщений нет, сборка не запускается.

На GitHub для этого нужны секреты `TELEGRAM_BOT_TOKEN`, `TELEGRAM_EDITOR_CODE` и `GITVERSE_TOKEN`, а также переменная `TELEGRAM_ALLOWED_CHAT_IDS`. `GITVERSE_TOKEN` — токен GitVerse с доступом к репозиториям. Пока его нет, новый выпуск не попадёт на GitVerse.

Выпуск отправляется как файл PDF, не как фото. Размер не больше 20 МБ. Новый файл заменяет `public/data/issue.pdf`.

Отдельный процесс `bot/index.js` по-прежнему пишет через GitHub API. По умолчанию это `probuzhdenie/probuzhdenie.github.io`, ветка `main`. Другой репозиторий задаётся переменной `GITHUB_REPO`.

Бот отвечает, когда PDF записан. Перед записью он поворачивает отсканированную страницу по тексту. Свёрстанный выпуск, где текст уже нарисован прямо, он оставляет как есть. Сайт рисует файл уже без этой проверки.
