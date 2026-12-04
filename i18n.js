/*
 * Ritm — traduceri (română, русский, English). Folosit și de server (bot), și de Mini App.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.I18N = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LANGS = ['ro', 'ru', 'en'];
  const LOCALE = { ro: 'ro-RO', ru: 'ru-RU', en: 'en-GB' };
  const LANG_NAME = { ro: 'Română', ru: 'Русский', en: 'English' };
  // index = getUTCDay() (0 = duminică)
  const WD = {
    ro: ['Du', 'Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ'],
    ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  };
  // forme de plural după Intl.PluralRules
  const DAYS = {
    ro: { one: 'zi', few: 'zile', other: 'de zile' },
    ru: { one: 'день', few: 'дня', many: 'дней', other: 'дня' },
    en: { one: 'day', other: 'days' }
  };

  const T = {
    ro: {
      today: 'Azi', yesterday: 'Ieri', tomorrow: 'Mâine',
      habits: 'Obiceiuri', tasks: 'Sarcini',
      empty_habits: 'Adaugă primul tău obicei zilnic<br>și începe un streak.',
      add_habit: 'Adaugă obicei',
      no_habits_day: 'Niciun obicei programat în această zi.',
      other_days: '+{n} în alte zile',
      no_done_tasks: 'Nicio sarcină finalizată în această zi.',
      quick_ph: 'Adaugă o sarcină…', quick_ph_for: 'Adaugă pentru {d}…',
      reminder: 'Memento zilnic', off: 'Oprit',
      foot_caption: 'Primești un mesaj în Telegram doar dacă ai rămas cu ceva nefăcut. Poți trimite botului și mesaje vocale.',
      demo: 'Mod demo · datele nu se salvează',
      in_a_row: 'la rând', keep_it: 'nu-l pierde',
      every_day: 'În fiecare zi', weekdays: 'Zile lucrătoare', weekend: 'Weekend',
      overdue: 'Restanță',
      perfect_day: '🎉 Zi perfectă! Totul e bifat.',
      cancel: 'Anulează', new: 'Nou', edit_habit: 'Editează obiceiul', save: 'Salvează', add: 'Adaugă',
      seg_habit: 'Obicei zilnic', seg_task: 'Sarcină',
      ph_habit: 'ex. Citesc 10 pagini', ph_task: 'ex. Cumpărături, achită factura…',
      repeat: 'Repetă', daily: 'Zilnic', weekdays_chip: 'Lucrătoare',
      icon: 'Pictogramă', color: 'Culoare', when: 'Când', other_date: 'Altă dată',
      time: 'Ora', no_time: 'Fără oră', also_calendar: 'Adaugă și în calendar',
      added_for: 'Adăugat pentru {d}', done: 'Gata',
      streak_current: 'Streak curent', record: 'Record', total: 'Total bifat', last30: 'Ultimele 30 zile',
      last12w: 'Ultimele 12 săptămâni', heat_hint: 'Atinge o zi ca s-o bifezi',
      edit: 'Editează', delete_habit: 'Șterge obiceiul', confirm_delete_habit: 'Ștergi obiceiul și tot istoricul lui?',
      task: 'Sarcină', habit: 'Obicei', move_tomorrow: 'Mută pe mâine', move_today: 'Mută pe azi',
      mark_undone: 'Marchează ca nefăcută', mark_done: 'Marchează ca făcută', delete: 'Șterge',
      moved_tomorrow: 'Mutată pe mâine', add_to_calendar: 'Adaugă în calendar',
      settings: 'Setări', language: 'Limba', timezone: 'Fus orar', reminder_at: 'Memento la {t}',
      reminder_caption: 'Dacă la ora aleasă mai ai obiceiuri sau sarcini nebifate, îți scriu în Telegram — cu butoane ca să le bifezi direct din chat. Sarcinile cu oră primesc și un memento la ora lor.',
      conn_error: 'Nu m-am putut conecta', retry: 'Încearcă din nou', net_error: 'Eroare de rețea',
      voice: 'Vocal', voice_listening: 'Te ascult…', voice_hint: 'Spune, de exemplu:<br>„Spală vesela azi la ora 21:00”',
      voice_processing: 'Procesez…', voice_confirm: 'Am înțeles corect?', voice_heard: 'Am auzit',
      yes_add: 'Da, adaugă', no_retry: 'Nu, mai încerc',
      mic_denied: 'Nu am acces la microfon. Poți trimite un mesaj vocal direct botului.',
      voice_unsupported: 'Înregistrarea nu merge aici. Trimite un mesaj vocal botului în chat.',
      voice_no_key: 'Recunoașterea vocală nu e configurată pe server (GROQ_API_KEY).',
      voice_empty: 'Nu am auzit nimic. Mai încearcă.',
      cal_title: 'Adaugi în calendar?', cal_sub: 'Alege calendarul de pe telefon',
      cal_apple: 'Calendar iPhone', cal_google: 'Google Calendar', cal_file: 'Trimite fișier .ics în chat',
      cal_no: 'Nu, mulțumesc', cal_sent: 'Fișierul e în chat — apasă pe el',
      task_added: 'Sarcină adăugată', habit_added: 'Obicei adăugat',
      e_title: 'Scrie un nume', e_limit: 'Ai atins limita', e_future: 'Nu poți bifa o zi din viitor',
      e_notfound: 'Nu mai există', e_time: 'Oră invalidă', e_invalid: 'Acțiune invalidă',
      e_auth: 'Deschide aplicația din Telegram.', e_private: 'Acest bot este privat.',

      b_welcome: '👋 Salut{name}! Eu sunt <b>Ritm</b> — obiceiurile și sarcinile tale zilnice.\n\n• Deschide aplicația ca să adaugi obiceiuri și să-ți crești streak-ul 🔥\n• Scrie-mi sau trimite-mi un <b>mesaj vocal</b> (ex. <i>„Spală vesela la ora 21:00”</i>) și devine sarcină\n• La ora <b>{t}</b> îți amintesc ce n-ai făcut\n\n/azi — ce mai ai de făcut\n/ora 21:00 — ora memento-ului\n/memento — pornește/oprește memento-ul\n/limba — schimbă limba\n/raport — raportul săptămânii\n\n↪ Poți și să-mi dai forward la un mesaj — devine sarcină.',
      b_left_today: '📋 <b>Azi mai ai de făcut:</b>',
      b_evening: '🌙 <b>Seara bună!</b> Iată ce a rămas pentru azi:',
      b_all_done: '🎉 <b>Totul e gata pentru azi!</b>\nStreak-urile tale sunt în siguranță.',
      b_keep: '🔥 {n} {days}, nu pierde streak-ul!',
      b_tap_hint: '<i>Apasă un buton ca să bifezi direct de aici.</i>',
      b_overdue: '(restanță)', b_open: '📱 Deschide Ritm',
      b_time_usage: 'Scrie ora așa: /ora 21:00', b_time_set: '⏰ Gata! Îți amintesc zilnic la {t}.',
      b_rem_on: '🔔 Memento pornit ({t}).', b_rem_off: '🔕 Memento oprit.',
      b_unknown: 'Nu cunosc comanda asta. Încearcă /help',
      b_added: '✅ Am adăugat:', b_undo: '↩️ Anulează', b_undone: '🗑 Anulat.', b_checked: '✅ Bifat',
      b_streak: '🔥 Streak: {n}',
      b_listening: '🎧 Ascult mesajul…',
      b_confirm: '🤔 <b>Am înțeles corect?</b>',
      b_heard: 'Am auzit: <i>„{text}”</i>',
      b_yes: '✅ Da, corect', b_no: '🔁 Nu, refac',
      b_retry: 'Ok, trimite din nou un mesaj vocal sau scrie textul.',
      b_voice_fail: '😕 Nu am reușit să înțeleg mesajul. Mai încearcă.',
      b_voice_off: '🎙 Recunoașterea vocală nu e configurată încă (lipsește GROQ_API_KEY pe server).',
      b_ask_cal: '📅 Adaug și în calendarul telefonului?',
      b_cal_yes: '📅 Da, adaugă', b_cal_no: 'Nu, mersi',
      b_expired: 'Cererea a expirat. Trimite din nou.',
      b_task_due: '⏰ E timpul: <b>{title}</b>',
      b_lang_pick: '🌐 Alege limba:', b_lang_set: '✅ Limba: Română',
      b_habit_new: '✨ Obicei nou: <b>{title}</b> — {days}',
      cmd_today: 'Ce mai am de făcut azi', cmd_time: 'Ora memento-ului, ex. /ora 21:00',
      cmd_rem: 'Pornește / oprește memento-ul', cmd_lang: 'Schimbă limba', cmd_start: 'Deschide aplicația',
      cmd_report: 'Raportul săptămânii',
      urgent: 'Urgent', deadline: 'Termen limită', due_by: 'Până pe {d}', due_in: 'încă {n} {days}', due_today: 'Termen: azi', due_tomorrow: 'Termen: mâine', due_over: 'Termen depășit · {d}',
      backup: 'Backup', backup_save: 'Salvează backup', backup_load: 'Încarcă backup din fișier', backup_caption: 'Backup-ul e un fișier .json cu toate obiceiurile, streak-urile și sarcinile. Păstrează-l în Fișiere (Files) sau în Saved Messages din Telegram.',
      backup_sent: 'Backup trimis în chat 📎', backup_copy: 'Copiază textul', backup_copied: 'Copiat! Lipește-l în Notițe sau Saved Messages.', backup_manual: 'Telefonul nu permite salvarea directă. Copiază textul de mai jos și păstrează-l (Notițe, Saved Messages):',
      restore_paste: 'sau lipește aici textul backup-ului', restore_btn: 'Restaurează', restore_confirm: 'Înlocuiești toate datele actuale cu cele din backup?', restore_ok: 'Datele au fost restaurate ✅', restore_bad: 'Fișierul nu e un backup Ritm valid',
      restore_info: 'Backup din {d}: {h} obiceiuri, {t} sarcini',
      b_cal_caption: '📅 Apasă pe fișier → „Adaugă la Calendar” ca să-l pui în calendarul iPhone-ului.', b_backup_caption: '💾 Backup Ritm · {d}\nPăstrează fișierul. Îl poți încărca oricând din aplicație → Backup.',
      cal_ios: 'Adaugă în Calendar', cal_ios_hint: 'Dacă nu se deschide calendarul, apasă pe ⋯ / Share și alege „Deschide în Safari”.',
      local_note: 'Datele tale se salvează în contul tău Telegram. Memento-urile, mesajele vocale și raportele vin din bot când serverul e pornit.',
      stats: 'Statistici', this_week: 'Săptămâna aceasta', vs_last: 'față de săpt. trecută', last_week_lbl: 'Săpt. trecută',
      perfect_days: 'Zile perfecte', tasks_done: 'Sarcini făcute', month_progress: 'Progres pe lună',
      best_weekday: 'Cea mai consecventă zi', best_weekday_txt: '{d} — {p}% din obiceiuri bifate', weakest_weekday: 'Cea mai grea: {d} ({p}%)',
      year: 'Ultimul an', less: 'Mai puțin', more: 'Mai mult', year_total: '{n} bifări în ultimul an',
      habits_30: 'Obiceiuri · ultimele 30 zile', no_data: 'Încă nu sunt destule date. Bifează câteva zile și revino 🙂',
      notifications: 'Notificări', morning: 'Mesaj de dimineață', weekly: 'Raport duminică seara',
      weekly_caption: 'Duminică la 20:00 primești procentul săptămânii, cel mai bun obicei și ce a mers greu.',
      from_n: 'De la {n}', original: 'Mesaj original', checked_off: 'Am bifat', undo: 'Anulează', undone: 'Anulat',
      b_morning: '☀️ <b>Bună dimineața{name}!</b>', b_morning_tasks: '<b>Azi ai de făcut:</b>', b_morning_habits: '<b>Obiceiurile de azi:</b>',
      b_morning_empty: 'Azi n-ai nimic planificat. Adaugă ceva sau bucură-te de zi 🙂',
      b_streak_short: '🔥 {n}',
      b_week_title: '📊 <b>Săptămâna ta</b> · {range}',
      b_week_rate: '🎯 Obiceiuri bifate: <b>{p}%</b>', b_trend_up: '📈 +{d}% față de săptămâna trecută', b_trend_down: '📉 −{d}% față de săptămâna trecută', b_trend_same: '➖ La fel ca săptămâna trecută',
      b_week_perfect: '🌟 Zile perfecte: <b>{n}</b> din 7', b_week_tasks: '✅ Sarcini făcute: <b>{n}</b>',
      b_week_best: '🏆 Cel mai bun obicei: {e} <b>{t}</b> — {p}%', b_week_hard: '💪 A mers mai greu: {e} <b>{t}</b> — {p}%. Încearcă o versiune mai mică săptămâna viitoare.',
      b_week_streak: '🔥 Cel mai lung streak: {e} <b>{t}</b> — {n} {days}', b_week_none: 'Săptămâna asta n-ai avut obiceiuri programate.',
      b_week_good: 'Săptămână excelentă! Continuă tot așa 💙', b_week_ok: 'O săptămână nouă e un nou început. Hai! 💙',
      b_fwd_from: '↪ Mesaj de la <b>{n}</b>:', b_checked_voice: '✅ <b>Am bifat:</b>', b_undo_done: '↩️ Am anulat bifarea.',
      b_report_btn: '📊 Statistici'
    },

    ru: {
      today: 'Сегодня', yesterday: 'Вчера', tomorrow: 'Завтра',
      habits: 'Привычки', tasks: 'Задачи',
      empty_habits: 'Добавь первую ежедневную привычку<br>и начни серию.',
      add_habit: 'Добавить привычку',
      no_habits_day: 'На этот день привычек нет.',
      other_days: '+{n} в другие дни',
      no_done_tasks: 'В этот день задачи не выполнялись.',
      quick_ph: 'Добавить задачу…', quick_ph_for: 'Добавить на {d}…',
      reminder: 'Ежедневное напоминание', off: 'Выкл.',
      foot_caption: 'Сообщение в Telegram придёт, только если что-то осталось невыполненным. Боту можно отправлять и голосовые.',
      demo: 'Демо-режим · данные не сохраняются',
      in_a_row: 'подряд', keep_it: 'не прерывай',
      every_day: 'Каждый день', weekdays: 'Будни', weekend: 'Выходные',
      overdue: 'Просрочено',
      perfect_day: '🎉 Идеальный день! Всё выполнено.',
      cancel: 'Отмена', new: 'Новое', edit_habit: 'Изменить привычку', save: 'Сохранить', add: 'Добавить',
      seg_habit: 'Привычка', seg_task: 'Задача',
      ph_habit: 'напр. Читать 10 страниц', ph_task: 'напр. Купить продукты, оплатить счёт…',
      repeat: 'Повтор', daily: 'Каждый день', weekdays_chip: 'Будни',
      icon: 'Значок', color: 'Цвет', when: 'Когда', other_date: 'Другая дата',
      time: 'Время', no_time: 'Без времени', also_calendar: 'Добавить в календарь',
      added_for: 'Добавлено на {d}', done: 'Готово',
      streak_current: 'Текущая серия', record: 'Рекорд', total: 'Всего', last30: 'За 30 дней',
      last12w: 'Последние 12 недель', heat_hint: 'Нажми на день, чтобы отметить',
      edit: 'Изменить', delete_habit: 'Удалить привычку', confirm_delete_habit: 'Удалить привычку и всю её историю?',
      task: 'Задача', habit: 'Привычка', move_tomorrow: 'Перенести на завтра', move_today: 'Перенести на сегодня',
      mark_undone: 'Отметить как невыполненную', mark_done: 'Отметить как выполненную', delete: 'Удалить',
      moved_tomorrow: 'Перенесено на завтра', add_to_calendar: 'Добавить в календарь',
      settings: 'Настройки', language: 'Язык', timezone: 'Часовой пояс', reminder_at: 'Напоминание в {t}',
      reminder_caption: 'Если к выбранному времени останутся невыполненные привычки или задачи, я напишу в Telegram — с кнопками, чтобы отметить прямо из чата. Задачи со временем получают напоминание в своё время.',
      conn_error: 'Не удалось подключиться', retry: 'Повторить', net_error: 'Ошибка сети',
      voice: 'Голос', voice_listening: 'Слушаю…', voice_hint: 'Скажи, например:<br>«Помыть посуду сегодня в 21:00»',
      voice_processing: 'Обрабатываю…', voice_confirm: 'Я правильно понял?', voice_heard: 'Я услышал',
      yes_add: 'Да, добавить', no_retry: 'Нет, ещё раз',
      mic_denied: 'Нет доступа к микрофону. Можно отправить голосовое прямо боту.',
      voice_unsupported: 'Запись здесь недоступна. Отправь голосовое боту в чат.',
      voice_no_key: 'Распознавание речи не настроено на сервере (GROQ_API_KEY).',
      voice_empty: 'Ничего не слышно. Попробуй ещё раз.',
      cal_title: 'Добавить в календарь?', cal_sub: 'Выбери календарь на телефоне',
      cal_apple: 'Календарь iPhone', cal_google: 'Google Календарь', cal_file: 'Отправить файл .ics в чат',
      cal_no: 'Нет, спасибо', cal_sent: 'Файл в чате — нажми на него',
      task_added: 'Задача добавлена', habit_added: 'Привычка добавлена',
      e_title: 'Введи название', e_limit: 'Достигнут лимит', e_future: 'Нельзя отметить будущий день',
      e_notfound: 'Уже не существует', e_time: 'Неверное время', e_invalid: 'Неверное действие',
      e_auth: 'Открой приложение из Telegram.', e_private: 'Это приватный бот.',

      b_welcome: '👋 Привет{name}! Я <b>Ritm</b> — твои ежедневные привычки и задачи.\n\n• Открой приложение, чтобы добавить привычки и растить серию 🔥\n• Напиши мне или отправь <b>голосовое</b> (напр. <i>«Помыть посуду в 21:00»</i>) — и это станет задачей\n• В <b>{t}</b> я напомню, что осталось\n\n/azi — что осталось на сегодня\n/ora 21:00 — время напоминания\n/memento — вкл/выкл напоминание\n/limba — сменить язык\n/raport — отчёт за неделю\n\n↪ Можно переслать мне любое сообщение — оно станет задачей.',
      b_left_today: '📋 <b>На сегодня осталось:</b>',
      b_evening: '🌙 <b>Добрый вечер!</b> Вот что осталось на сегодня:',
      b_all_done: '🎉 <b>На сегодня всё сделано!</b>\nТвои серии в безопасности.',
      b_keep: '🔥 {n} {days}, не прерывай серию!',
      b_tap_hint: '<i>Нажми кнопку, чтобы отметить прямо здесь.</i>',
      b_overdue: '(просрочено)', b_open: '📱 Открыть Ritm',
      b_time_usage: 'Напиши время так: /ora 21:00', b_time_set: '⏰ Готово! Буду напоминать каждый день в {t}.',
      b_rem_on: '🔔 Напоминание включено ({t}).', b_rem_off: '🔕 Напоминание выключено.',
      b_unknown: 'Не знаю такой команды. Попробуй /help',
      b_added: '✅ Добавлено:', b_undo: '↩️ Отменить', b_undone: '🗑 Отменено.', b_checked: '✅ Отмечено',
      b_streak: '🔥 Серия: {n}',
      b_listening: '🎧 Слушаю сообщение…',
      b_confirm: '🤔 <b>Я правильно понял?</b>',
      b_heard: 'Я услышал: <i>«{text}»</i>',
      b_yes: '✅ Да, верно', b_no: '🔁 Нет, заново',
      b_retry: 'Хорошо, отправь голосовое ещё раз или напиши текстом.',
      b_voice_fail: '😕 Не удалось разобрать сообщение. Попробуй ещё раз.',
      b_voice_off: '🎙 Распознавание речи ещё не настроено (нет GROQ_API_KEY на сервере).',
      b_ask_cal: '📅 Добавить и в календарь телефона?',
      b_cal_yes: '📅 Да, добавить', b_cal_no: 'Нет, спасибо',
      b_expired: 'Запрос устарел. Отправь заново.',
      b_task_due: '⏰ Пора: <b>{title}</b>',
      b_lang_pick: '🌐 Выбери язык:', b_lang_set: '✅ Язык: Русский',
      b_habit_new: '✨ Новая привычка: <b>{title}</b> — {days}',
      cmd_today: 'Что осталось на сегодня', cmd_time: 'Время напоминания, напр. /ora 21:00',
      cmd_rem: 'Вкл / выкл напоминание', cmd_lang: 'Сменить язык', cmd_start: 'Открыть приложение',
      cmd_report: 'Отчёт за неделю',
      urgent: 'Срочно', deadline: 'Крайний срок', due_by: 'До {d}', due_in: 'осталось {n} {days}', due_today: 'Срок: сегодня', due_tomorrow: 'Срок: завтра', due_over: 'Срок истёк · {d}',
      backup: 'Резервная копия', backup_save: 'Сохранить копию', backup_load: 'Загрузить копию из файла', backup_caption: 'Резервная копия — файл .json со всеми привычками, сериями и задачами. Храни его в «Файлах» или в «Избранном» Telegram.',
      backup_sent: 'Копия отправлена в чат 📎', backup_copy: 'Скопировать текст', backup_copied: 'Скопировано! Вставь в Заметки или Избранное.', backup_manual: 'Телефон не разрешает сохранить файл напрямую. Скопируй текст ниже и сохрани его (Заметки, Избранное):',
      restore_paste: 'или вставь сюда текст копии', restore_btn: 'Восстановить', restore_confirm: 'Заменить все текущие данные данными из копии?', restore_ok: 'Данные восстановлены ✅', restore_bad: 'Это не резервная копия Ritm',
      restore_info: 'Копия от {d}: привычек {h}, задач {t}',
      b_cal_caption: '📅 Нажми на файл → «Добавить в Календарь», чтобы добавить в календарь iPhone.', b_backup_caption: '💾 Резервная копия Ritm · {d}\nСохрани файл. Его можно загрузить в приложении → Резервная копия.',
      cal_ios: 'Добавить в Календарь', cal_ios_hint: 'Если календарь не открылся, нажми ⋯ / Поделиться и выбери «Открыть в Safari».',
      local_note: 'Данные сохраняются в твоём аккаунте Telegram. Напоминания, голосовые и отчёты приходят от бота, когда сервер запущен.',
      stats: 'Статистика', this_week: 'Эта неделя', vs_last: 'к прошлой неделе', last_week_lbl: 'Прошлая неделя',
      perfect_days: 'Идеальные дни', tasks_done: 'Задач выполнено', month_progress: 'Прогресс за месяц',
      best_weekday: 'Самый стабильный день', best_weekday_txt: '{d} — выполнено {p}% привычек', weakest_weekday: 'Самый трудный: {d} ({p}%)',
      year: 'Последний год', less: 'Меньше', more: 'Больше', year_total: '{n} отметок за последний год',
      habits_30: 'Привычки · последние 30 дней', no_data: 'Пока мало данных. Отмечай привычки несколько дней и возвращайся 🙂',
      notifications: 'Уведомления', morning: 'Утреннее сообщение', weekly: 'Воскресный отчёт',
      weekly_caption: 'В воскресенье в 20:00 придёт процент за неделю, лучшая привычка и то, что давалось труднее.',
      from_n: 'От {n}', original: 'Исходное сообщение', checked_off: 'Отмечено', undo: 'Отменить', undone: 'Отменено',
      b_morning: '☀️ <b>Доброе утро{name}!</b>', b_morning_tasks: '<b>Сегодня нужно сделать:</b>', b_morning_habits: '<b>Привычки на сегодня:</b>',
      b_morning_empty: 'На сегодня ничего не запланировано. Добавь что-нибудь или просто наслаждайся днём 🙂',
      b_streak_short: '🔥 {n}',
      b_week_title: '📊 <b>Твоя неделя</b> · {range}',
      b_week_rate: '🎯 Привычки выполнены: <b>{p}%</b>', b_trend_up: '📈 +{d}% к прошлой неделе', b_trend_down: '📉 −{d}% к прошлой неделе', b_trend_same: '➖ Как на прошлой неделе',
      b_week_perfect: '🌟 Идеальных дней: <b>{n}</b> из 7', b_week_tasks: '✅ Задач выполнено: <b>{n}</b>',
      b_week_best: '🏆 Лучшая привычка: {e} <b>{t}</b> — {p}%', b_week_hard: '💪 Труднее всего: {e} <b>{t}</b> — {p}%. Попробуй на следующей неделе облегчённую версию.',
      b_week_streak: '🔥 Самая длинная серия: {e} <b>{t}</b> — {n} {days}', b_week_none: 'На этой неделе не было запланированных привычек.',
      b_week_good: 'Отличная неделя! Так держать 💙', b_week_ok: 'Новая неделя — новый старт. Вперёд! 💙',
      b_fwd_from: '↪ Сообщение от <b>{n}</b>:', b_checked_voice: '✅ <b>Отмечено:</b>', b_undo_done: '↩️ Отметка отменена.',
      b_report_btn: '📊 Статистика'
    },

    en: {
      today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow',
      habits: 'Habits', tasks: 'Tasks',
      empty_habits: 'Add your first daily habit<br>and start a streak.',
      add_habit: 'Add habit',
      no_habits_day: 'No habits scheduled for this day.',
      other_days: '+{n} on other days',
      no_done_tasks: 'No tasks completed this day.',
      quick_ph: 'Add a task…', quick_ph_for: 'Add for {d}…',
      reminder: 'Daily reminder', off: 'Off',
      foot_caption: 'You only get a Telegram message if something is still left undone. You can send the bot voice messages too.',
      demo: 'Demo mode · data is not saved',
      in_a_row: 'in a row', keep_it: 'keep it going',
      every_day: 'Every day', weekdays: 'Weekdays', weekend: 'Weekend',
      overdue: 'Overdue',
      perfect_day: '🎉 Perfect day! Everything done.',
      cancel: 'Cancel', new: 'New', edit_habit: 'Edit habit', save: 'Save', add: 'Add',
      seg_habit: 'Daily habit', seg_task: 'Task',
      ph_habit: 'e.g. Read 10 pages', ph_task: 'e.g. Groceries, pay the bill…',
      repeat: 'Repeat', daily: 'Daily', weekdays_chip: 'Weekdays',
      icon: 'Icon', color: 'Color', when: 'When', other_date: 'Other date',
      time: 'Time', no_time: 'No time', also_calendar: 'Also add to calendar',
      added_for: 'Added for {d}', done: 'Done',
      streak_current: 'Current streak', record: 'Best', total: 'Total', last30: 'Last 30 days',
      last12w: 'Last 12 weeks', heat_hint: 'Tap a day to mark it',
      edit: 'Edit', delete_habit: 'Delete habit', confirm_delete_habit: 'Delete this habit and all its history?',
      task: 'Task', habit: 'Habit', move_tomorrow: 'Move to tomorrow', move_today: 'Move to today',
      mark_undone: 'Mark as not done', mark_done: 'Mark as done', delete: 'Delete',
      moved_tomorrow: 'Moved to tomorrow', add_to_calendar: 'Add to calendar',
      settings: 'Settings', language: 'Language', timezone: 'Time zone', reminder_at: 'Reminder at {t}',
      reminder_caption: 'If anything is still unchecked at the chosen time, I\'ll message you on Telegram — with buttons to check it off right from the chat. Tasks with a time also get a reminder at that time.',
      conn_error: 'Couldn\'t connect', retry: 'Try again', net_error: 'Network error',
      voice: 'Voice', voice_listening: 'Listening…', voice_hint: 'Say, for example:<br>"Wash the dishes today at 9 pm"',
      voice_processing: 'Processing…', voice_confirm: 'Did I get it right?', voice_heard: 'I heard',
      yes_add: 'Yes, add it', no_retry: 'No, try again',
      mic_denied: 'No microphone access. You can send a voice message to the bot instead.',
      voice_unsupported: 'Recording isn\'t available here. Send a voice message to the bot in chat.',
      voice_no_key: 'Speech recognition isn\'t configured on the server (GROQ_API_KEY).',
      voice_empty: 'I didn\'t hear anything. Try again.',
      cal_title: 'Add to calendar?', cal_sub: 'Choose your phone\'s calendar',
      cal_apple: 'iPhone Calendar', cal_google: 'Google Calendar', cal_file: 'Send .ics file to chat',
      cal_no: 'No, thanks', cal_sent: 'File sent to chat — tap it',
      task_added: 'Task added', habit_added: 'Habit added',
      e_title: 'Enter a name', e_limit: 'Limit reached', e_future: 'You can\'t mark a future day',
      e_notfound: 'No longer exists', e_time: 'Invalid time', e_invalid: 'Invalid action',
      e_auth: 'Open the app from Telegram.', e_private: 'This bot is private.',

      b_welcome: '👋 Hi{name}! I\'m <b>Ritm</b> — your daily habits and tasks.\n\n• Open the app to add habits and grow your streak 🔥\n• Text me or send a <b>voice message</b> (e.g. <i>"Wash the dishes at 9 pm"</i>) and it becomes a task\n• At <b>{t}</b> I\'ll remind you of what\'s left\n\n/azi — what\'s left today\n/ora 21:00 — reminder time\n/memento — reminder on/off\n/limba — change language\n/raport — weekly report\n\n↪ You can also forward me any message — it becomes a task.',
      b_left_today: '📋 <b>Still to do today:</b>',
      b_evening: '🌙 <b>Good evening!</b> Here\'s what\'s left for today:',
      b_all_done: '🎉 <b>All done for today!</b>\nYour streaks are safe.',
      b_keep: '🔥 {n} {days}, don\'t break the streak!',
      b_tap_hint: '<i>Tap a button to check it off right here.</i>',
      b_overdue: '(overdue)', b_open: '📱 Open Ritm',
      b_time_usage: 'Write the time like this: /ora 21:00', b_time_set: '⏰ Done! I\'ll remind you daily at {t}.',
      b_rem_on: '🔔 Reminder on ({t}).', b_rem_off: '🔕 Reminder off.',
      b_unknown: 'I don\'t know that command. Try /help',
      b_added: '✅ Added:', b_undo: '↩️ Undo', b_undone: '🗑 Undone.', b_checked: '✅ Done',
      b_streak: '🔥 Streak: {n}',
      b_listening: '🎧 Listening…',
      b_confirm: '🤔 <b>Did I get it right?</b>',
      b_heard: 'I heard: <i>"{text}"</i>',
      b_yes: '✅ Yes, correct', b_no: '🔁 No, redo',
      b_retry: 'OK, send the voice message again or type the text.',
      b_voice_fail: '😕 I couldn\'t understand the message. Please try again.',
      b_voice_off: '🎙 Speech recognition isn\'t set up yet (GROQ_API_KEY missing on the server).',
      b_ask_cal: '📅 Also add it to your phone\'s calendar?',
      b_cal_yes: '📅 Yes, add', b_cal_no: 'No, thanks',
      b_expired: 'This request expired. Please send it again.',
      b_task_due: '⏰ Time for: <b>{title}</b>',
      b_lang_pick: '🌐 Choose a language:', b_lang_set: '✅ Language: English',
      b_habit_new: '✨ New habit: <b>{title}</b> — {days}',
      cmd_today: 'What\'s left today', cmd_time: 'Reminder time, e.g. /ora 21:00',
      cmd_rem: 'Reminder on / off', cmd_lang: 'Change language', cmd_start: 'Open the app',
      cmd_report: 'Weekly report',
      urgent: 'Urgent', deadline: 'Deadline', due_by: 'By {d}', due_in: '{n} {days} left', due_today: 'Due today', due_tomorrow: 'Due tomorrow', due_over: 'Overdue · {d}',
      backup: 'Backup', backup_save: 'Save backup', backup_load: 'Load backup from file', backup_caption: 'The backup is a .json file with all your habits, streaks and tasks. Keep it in Files or in Telegram Saved Messages.',
      backup_sent: 'Backup sent to chat 📎', backup_copy: 'Copy text', backup_copied: 'Copied! Paste it into Notes or Saved Messages.', backup_manual: 'Your phone doesn\'t allow saving directly. Copy the text below and keep it (Notes, Saved Messages):',
      restore_paste: 'or paste the backup text here', restore_btn: 'Restore', restore_confirm: 'Replace all current data with the backup?', restore_ok: 'Data restored ✅', restore_bad: 'This is not a valid Ritm backup',
      restore_info: 'Backup from {d}: {h} habits, {t} tasks',
      b_cal_caption: '📅 Tap the file → "Add to Calendar" to put it in your iPhone calendar.', b_backup_caption: '💾 Ritm backup · {d}\nKeep this file. You can load it anytime in the app → Backup.',
      cal_ios: 'Add to Calendar', cal_ios_hint: 'If Calendar doesn\'t open, tap ⋯ / Share and choose "Open in Safari".',
      local_note: 'Your data is saved in your Telegram account. Reminders, voice messages and reports come from the bot when the server is running.',
      stats: 'Statistics', this_week: 'This week', vs_last: 'vs last week', last_week_lbl: 'Last week',
      perfect_days: 'Perfect days', tasks_done: 'Tasks done', month_progress: 'Monthly progress',
      best_weekday: 'Most consistent day', best_weekday_txt: '{d} — {p}% of habits done', weakest_weekday: 'Hardest: {d} ({p}%)',
      year: 'Last year', less: 'Less', more: 'More', year_total: '{n} check-ins in the last year',
      habits_30: 'Habits · last 30 days', no_data: 'Not enough data yet. Check off a few days and come back 🙂',
      notifications: 'Notifications', morning: 'Morning message', weekly: 'Sunday report',
      weekly_caption: 'On Sunday at 20:00 you get your weekly percentage, best habit and what was harder.',
      from_n: 'From {n}', original: 'Original message', checked_off: 'Checked off', undo: 'Undo', undone: 'Undone',
      b_morning: '☀️ <b>Good morning{name}!</b>', b_morning_tasks: '<b>On your list today:</b>', b_morning_habits: '<b>Today\'s habits:</b>',
      b_morning_empty: 'Nothing planned for today. Add something or just enjoy the day 🙂',
      b_streak_short: '🔥 {n}',
      b_week_title: '📊 <b>Your week</b> · {range}',
      b_week_rate: '🎯 Habits completed: <b>{p}%</b>', b_trend_up: '📈 +{d}% vs last week', b_trend_down: '📉 −{d}% vs last week', b_trend_same: '➖ Same as last week',
      b_week_perfect: '🌟 Perfect days: <b>{n}</b> of 7', b_week_tasks: '✅ Tasks done: <b>{n}</b>',
      b_week_best: '🏆 Best habit: {e} <b>{t}</b> — {p}%', b_week_hard: '💪 Harder one: {e} <b>{t}</b> — {p}%. Try a smaller version next week.',
      b_week_streak: '🔥 Longest streak: {e} <b>{t}</b> — {n} {days}', b_week_none: 'No habits were scheduled this week.',
      b_week_good: 'Great week! Keep it up 💙', b_week_ok: 'A new week is a fresh start. Let\'s go! 💙',
      b_fwd_from: '↪ Message from <b>{n}</b>:', b_checked_voice: '✅ <b>Checked off:</b>', b_undo_done: '↩️ Check-off undone.',
      b_report_btn: '📊 Statistics'
    }
  };


  // fraze motivaționale (fără atribuire)
  const QUOTES = {
    ro: ['Nu trebuie să fie perfect. Trebuie doar să fie azi.', 'Pașii mici, repetați, bat motivația mare de o zi.', 'Fiecare bifă e un vot pentru omul care vrei să devii.', 'Nu rata de două ori la rând. Atât.', 'Începe cu 2 minute. Restul vine singur.', 'Disciplina e să-ți amintești ce vrei cu adevărat.', 'Azi e o zi bună să-ți continui streak-ul.', 'Progresul lent tot progres e.', 'Fă-o ușor de început și greu de sărit.', 'Nu numărul de ore contează, ci faptul că apari.', 'Mediul bate voința. Pregătește-ți ziua.', 'O zi bună e făcută din câteva lucruri mici făcute bine.'],
    ru: ['Не обязательно идеально. Главное — сегодня.', 'Маленькие шаги каждый день сильнее большой мотивации на один день.', 'Каждая отметка — голос за того, кем ты хочешь стать.', 'Не пропускай дважды подряд. Только и всего.', 'Начни с двух минут. Дальше пойдёт само.', 'Дисциплина — это помнить, чего ты на самом деле хочешь.', 'Сегодня отличный день, чтобы продолжить серию.', 'Медленный прогресс — тоже прогресс.', 'Сделай так, чтобы начать было легко, а пропустить — трудно.', 'Важно не количество часов, а то, что ты приходишь.', 'Окружение сильнее силы воли. Подготовь свой день.', 'Хороший день складывается из нескольких маленьких дел.'],
    en: ['It doesn\'t have to be perfect. It just has to be today.', 'Small steps, repeated, beat big motivation that lasts a day.', 'Every check-off is a vote for the person you want to become.', 'Never miss twice in a row. That\'s it.', 'Start with two minutes. The rest follows.', 'Discipline is remembering what you really want.', 'Today is a good day to keep your streak going.', 'Slow progress is still progress.', 'Make it easy to start and hard to skip.', 'It\'s not about the hours, it\'s about showing up.', 'Environment beats willpower. Set up your day.', 'A good day is a few small things done well.']
  };
  function quote(lang, key) {
    const list = QUOTES[norm(lang)];
    const n = Math.floor(Date.parse(key + 'T00:00:00Z') / 86400000);
    return list[((n % list.length) + list.length) % list.length];
  }

  function norm(lang) { return LANGS.includes(lang) ? lang : 'ro'; }
  function t(lang, key, vars) {
    const l = norm(lang);
    let s = (T[l] && T[l][key]) != null ? T[l][key] : (T.ro[key] != null ? T.ro[key] : key);
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  }
  const prCache = {};
  function days(lang, n) {
    const l = norm(lang);
    prCache[l] = prCache[l] || new Intl.PluralRules(LOCALE[l]);
    const forms = DAYS[l];
    return forms[prCache[l].select(n)] || forms.other;
  }
  function detect(code) {
    const c = String(code || '').toLowerCase().slice(0, 2);
    if (['ru', 'uk', 'be', 'kk'].includes(c)) return 'ru';
    if (c === 'ro' || c === 'mo') return 'ro';
    if (c === 'en') return 'en';
    return 'ro';
  }
  function daysLabel(lang, ds) {
    const s = [...ds].sort().join(',');
    if (s === '0,1,2,3,4,5,6') return t(lang, 'every_day');
    if (s === '1,2,3,4,5') return t(lang, 'weekdays');
    if (s === '0,6') return t(lang, 'weekend');
    return [1, 2, 3, 4, 5, 6, 0].filter(d => ds.includes(d)).map(d => WD[norm(lang)][d]).join(', ');
  }
  function fmtDate(lang, key, opts) {
    return new Intl.DateTimeFormat(LOCALE[norm(lang)], Object.assign({ timeZone: 'UTC' }, opts)).format(new Date(key + 'T00:00:00Z'));
  }

  return { LANGS, LOCALE, LANG_NAME, WD, t, days, detect, daysLabel, fmtDate, norm, quote };
});
