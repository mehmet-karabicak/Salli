(() => {
  globalThis.Salli ??= {};
  Salli.languages = {
    en: {
      phrases: ['Prophet Muhammad', 'Prophet Mohammed', 'Prophet Mohammad', 'Prophet Muhammed',
        'The Prophet Muhammad', 'The Prophet Mohammed', 'The Prophet Mohammad', 'The Prophet Muhammed',
        'The Messenger of Allah', 'Messenger of Allah', "Allah’s Messenger", 'The Prophet of Islam'],
      titles: ['The Prophet', 'The Messenger', 'Our Prophet', 'Our Messenger', 'Rasulullah', 'rasulallah', 'Rasul Allah', 'Rasulollah'],
      titleNames: ['Adam', 'Idris', 'Enoch', 'Nuh', 'Noah', 'Hud', 'Salih', 'Saleh',
        'Ibrahim', 'Abraham', 'Lut', 'Lot', 'Ismail', 'Ishmael', 'Ishaq', 'Isaac',
        'Yaqub', 'Jacob', 'Yusuf', 'Joseph', 'Ayyub', 'Job', 'Shuayb', 'Shu’ayb', 'Jethro',
        'Musa', 'Moses', 'Harun', 'Aaron', 'Dhul Kifl', 'Dawud', 'David', 'Sulayman',
        'Solomon', 'Ilyas', 'Elijah', 'Al-Yasa', 'Elisha', 'Yunus', 'Jonah', 'Zakariya',
        'Zechariah', 'Yahya', 'John', 'Isa', 'Jesus', 'Joshua', 'Samuel', 'Daniel',
        'Ezekiel', 'Isaiah', 'Jeremiah'],
      extended: [], names: ['Muhammad', 'Mohammed', 'Mohammad', 'Muhammed']
    },
    ar: {
      phrases: ['رسول الله', 'النبي محمد', 'محمد رسول الله', 'نبينا محمد',
        'خاتم الأنبياء', 'خاتم النبيين', 'سيدنا محمد'],
      titles: ['النبي', 'الرسول', 'نبينا', 'رسولنا', 'نبينا الكريم', 'النبي الكريم', 'الرسول الكريم'],
      titleNames: ['آدم', 'إدريس', 'نوح', 'هود', 'صالح', 'إبراهيم', 'لوط', 'إسماعيل',
        'إسحاق', 'يعقوب', 'يوسف', 'أيوب', 'شعيب', 'موسى', 'هارون', 'ذو الكفل', 'ذي الكفل',
        'داود', 'داوود', 'سليمان', 'إلياس', 'اليسع', 'يونس', 'زكريا', 'يحيى', 'عيسى',
        'يوشع', 'شمويل', 'دانيال', 'حزقيال', 'إشعياء', 'إرميا', 'المسيح'],
      extended: ['المصطفى'], names: ['محمد']
    },
    tr: {
      phrases: ['Hz. Muhammed', 'Hazreti Muhammed', 'Peygamberimiz', 'Peygamber Efendimiz',
        'Hz. Muhammed Mustafa', 'Allah’ın Resulü', 'Allah’ın Rasulü', 'Resulullah',
        'Rasulullah', 'Muhammed Peygamber', 'Efendimiz Muhammed'],
      extended: ['Peygamberimiz Muhammed', 'Efendimiz'], names: ['Muhammed', 'Muhammet']
    },
    fa: {
      phrases: ['پیامبر اسلام', 'حضرت محمد', 'رسول خدا', 'پیامبر اکرم', 'پیامبر گرامی اسلام', 'حضرت محمد مصطفی'],
      extended: ['پیامبر اعظم', 'پیامبر ما'], names: ['محمد']
    }
  };
  Salli.honorifics = {
    full: ['ﷺ', 'صلى الله عليه وسلم', 'صلى الله عليه وعلى آله وسلم', 'عليه الصلاة والسلام',
      'عليه أفضل الصلاة والسلام', 'صلی الله علیه و آله وسلم', 'Peace be upon him',
      'Peace and blessings be upon him', 'May Allah send peace and blessings upon him',
      'Sallallahu alayhi wa sallam', 'Sallallahu alaihi wasallam', 'Salallahu alayhi wasalam',
      'Sallallahu aleyhi ve sellem', 'Aleyhissalatu vesselam', 'Aleyhissalâtü vesselâm'],
    short: ['PBUH', 'pbuh', 'saws', 's.a.w.', 's.a.v.', 's.a.v', 's.a.w', 'SAW', 'SAWS', 'S.A.W.', 'SAV', 'SAVS', 'S.A.V.', '(ص)', 'ص']
  };
})();
