# ZavoraTeam Website

Публичный каталог самостоятельных браузерных приложений и инструментов ZavoraTeam.

**Сайт:** https://zavorateam.github.io

## Архитектура

Главная страница и девять информационных маршрутов собираются из ZTMF 1.0 через Lumo Framework. Timeline, Timeline Editor Pro и Kaleidoskopus 2 собираются отдельными static page builds и размещаются в `/apps/`.
Электрички сохраняются отдельной статической страницей со своими ресурсами. Приложение развивается отдельно и не является модулем Lumo.
Старые исходники ZTMF сохранены в `_legacy_ztmf/templates/` для истории; каталог не публикуется GitHub Pages.

## Приложения

- `/apps/timeline/` — «Линейка Победы», историческая хронология.
- `/apps/timeline-editor/` — редактор наборов Timeline с JSON и Gist.
- `/apps/kaleidoskopus/` — аудиореактивная визуализация.
- `/templates/electrichki.html` — железнодорожное табло.

## Остальные инструменты

Ссылки на форматтеры, обучающие материалы, аккумуляторы, модификации, URL checker, справочник стран, favicon generator и текстовые утилиты расположены в каталоге на главной странице.
Сохранились и отдельные HTML-приложения в `templates/`, а также их собственные resource directories.

## Сборка и публикация

GitHub Actions закрепляет версию Lumo Framework по commit SHA, запускает его тесты, собирает ZTMF site manifest и три приложения, затем накладывает результат на Jekyll output. Перед Pages deployment выполняется проверка файлового графа и отсутствие устаревших runtime-ресурсов.
Локальная сборка требует Node.js 22 и checkout репозитория zavorateam/lumo-framework на commit, зафиксированном в `.github/workflows/jekyll-gh-pages.yml`.
Полное описание переноса: docs/MIGRATION_ZTMF.md.
